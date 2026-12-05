import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';

import type { AuthTokens, JwtPayload, User, UserRole } from '@cognimesh/shared-types';
import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import { AppError, Errors } from '../../middleware/error-handler.js';
import type { AuthRepository } from './auth.repository.js';
import { BASE_LOCK_SECONDS, PICTURES, normalizeLoginCode, pictureSecret } from './picture-password.js';

const BCRYPT_ROUNDS = 12;
const REFRESH_TOKEN_BYTES = 48;

// Dummy hash used for constant-time comparison when a user has no password set.
// Prevents timing-based email enumeration for SSO-only accounts.
const DUMMY_HASH = '$2b$12$invalidhashpadding000000000000000000000000000000000000000';

const classCodeNotFound = () =>
  new AppError('CLASS_CODE_NOT_FOUND', "We couldn't find that class code. Check it with your teacher.", 404);

export interface RegisterStudentInput {
  email: string;
  password: string;
  displayName: string;
  gradeLevel: string;
}

export interface RegisterParentInput {
  email: string;
  password: string;
  displayName: string;
}

export interface RegisterChildInput {
  parentName: string;
  email: string;
  password: string;
  childName: string;
  gradeLevel: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthService {
  constructor(private readonly repo: AuthRepository) {}

  async registerTeacher(input: { email: string; password: string; displayName: string }): Promise<{
    user: User;
    tokens: AuthTokens & { refreshToken: string };
  }> {
    if (!env.ENABLE_TEACHER_LOGIN) {
      throw Errors.forbidden('Teacher accounts are temporarily unavailable');
    }

    const existing = await this.repo.findUserByEmail(input.email);
    if (existing) {
      throw Errors.conflict('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await this.repo.createUser({
      email: input.email,
      passwordHash,
      role: 'teacher',
    });

    await this.repo.createTeacher({
      userId: user.id,
      displayName: input.displayName,
    });

    const tokens = await this.issueTokens(user, undefined);
    return { user, tokens };
  }

  async registerParent(input: RegisterParentInput, meta: { ipAddress: string; userAgent?: string }): Promise<{
    user: User;
    tokens: AuthTokens & { refreshToken: string };
  }> {
    const existing = await this.repo.findUserByEmail(input.email);
    if (existing) throw Errors.conflict('An account with this email already exists');

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await this.repo.createUser({ email: input.email, passwordHash, role: 'parent' as UserRole });

    await this.repo.createParent({
      userId: user.id,
      coppaConsentIp: meta.ipAddress,
    });

    // Log COPPA consent event
    const parentId = await this.repo.findParentIdByUserId(user.id);
    if (parentId) {
      await this.repo.logCoppaEvent({
        parentId,
        eventType: 'consent_given',
        ipAddress: meta.ipAddress,
        ...(meta.userAgent && { userAgent: meta.userAgent }),
      });
    }

    const tokens = await this.issueTokens(user, meta);
    return { user, tokens };
  }

  /**
   * A parent or guardian signs their child up and consents (COPPA's
   * parental-consent basis). The child signs in with the parent's email and
   * password; the parent is recorded without a login of their own.
   */
  async registerChild(input: RegisterChildInput, meta: { ipAddress: string; userAgent?: string }): Promise<{
    user: User;
    tokens: AuthTokens & { refreshToken: string };
  }> {
    const existing = await this.repo.findUserByEmail(input.email);
    if (existing) throw Errors.conflict('An account with this email already exists');

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    let user: User;
    try {
      user = await this.repo.createFamilyAccount({
        email: input.email,
        passwordHash,
        childName: input.childName,
        gradeLevel: input.gradeLevel,
        parentName: input.parentName,
        ipAddress: meta.ipAddress,
        ...(meta.userAgent && { userAgent: meta.userAgent }),
      });
    } catch (err) {
      // A second submit of the same form races the check above.
      if ((err as { code?: string }).code === '23505') throw Errors.conflict('An account with this email already exists');
      throw err;
    }

    const tokens = await this.issueTokens(user, meta);
    return { user, tokens };
  }

  /**
   * Creates the user + student records without issuing tokens — used both
   * by registerStudent (self-registration, which then logs the new account
   * in) and by ClassroomService.provisionStudent (teacher-created accounts,
   * where it's the teacher's session that's active, not the student's).
   */
  async createStudentRecord(input: RegisterStudentInput, provisionedByTeacherId?: string): Promise<{ user: User; studentId: string }> {
    const existing = await this.repo.findUserByEmail(input.email);
    if (existing) {
      throw Errors.conflict('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await this.repo.createUser({
      email: input.email,
      passwordHash,
      role: 'student',
    });

    const studentId = await this.repo.createStudent({
      userId: user.id,
      displayName: input.displayName,
      gradeLevel: input.gradeLevel,
      ...(provisionedByTeacherId && { provisionedByTeacherId }),
    });

    return { user, studentId };
  }

  async registerStudent(input: RegisterStudentInput): Promise<{
    user: User;
    tokens: AuthTokens & { refreshToken: string };
  }> {
    const { user } = await this.createStudentRecord(input);
    const tokens = await this.issueTokens(user, undefined);
    return { user, tokens };
  }

  /**
   * Google SSO via authorization code flow with PKCE + OIDC nonce verification.
   *
   * Lookup order for existing accounts:
   *  1. By google_sub (stable across email changes)
   *  2. By email (links existing password accounts on first SSO login)
   *
   * On first email match: stores google_sub on the existing account so future
   * logins use the faster and more reliable sub-based lookup.
   */
  async googleLoginWithCode(
    code: string,
    redirectUri: string,
    role: 'teacher' | 'student',
    meta: { userAgent?: string; ipAddress?: string },
    codeVerifier?: string,
    expectedNonce?: string
  ): Promise<{ user: User; tokens: AuthTokens & { refreshToken: string }; isNewUser: boolean; displayName: string }> {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      throw Errors.badRequest('Google SSO is not configured');
    }

    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, redirectUri);

    // Exchange auth code for tokens, forwarding PKCE verifier when provided
    let idToken: string;
    try {
      const tokenResponse = await (codeVerifier
        ? client.getToken({ code, codeVerifier })
        : client.getToken(code));
      const { tokens } = tokenResponse;
      idToken = tokens.id_token ?? '';
      if (!idToken) throw new Error('No id_token in response');
    } catch (err) {
      logger.warn({ err, role, redirectUri }, 'Google code exchange failed');
      throw Errors.unauthorized('Failed to exchange Google authorization code');
    }

    // Verify the ID token signature and audience
    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken,
        audience: env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch (err) {
      logger.warn({ err, role }, 'Google ID token verification failed');
      throw Errors.unauthorized('Invalid Google ID token');
    }

    if (!payload?.email || !payload.sub) {
      throw Errors.unauthorized('Google token missing required claims');
    }
    if (!payload.email_verified) {
      throw Errors.unauthorized('Google email is not verified');
    }

    // OIDC nonce check — constant-time to avoid timing side channels
    if (expectedNonce) {
      const actual = payload.nonce ?? '';
      const a = Buffer.from(actual);
      const b = Buffer.from(expectedNonce);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        logger.warn({ role, sub: payload.sub }, 'Google ID token nonce mismatch');
        throw Errors.unauthorized('Google ID token nonce mismatch');
      }
    }

    const googleSub = payload.sub;
    const email = payload.email.toLowerCase();
    const googleDisplayName = payload.name ?? email.split('@')[0] ?? 'User';

    // 1. Look up by stable google_sub (handles email changes transparently)
    let existing = await this.repo.findUserByGoogleSub(googleSub);

    // 2. Fall back to email match for accounts that predate SSO or used password
    if (!existing) {
      existing = await this.repo.findUserByEmail(email);
      if (existing) {
        // Link this Google identity to the existing account permanently
        await this.repo.setGoogleSub(existing.id, googleSub);
        logger.info({ userId: existing.id, role: existing.role }, 'Linked Google account to existing user');
      }
    }

    if (existing) {
      if (existing.role === 'teacher' && !env.ENABLE_TEACHER_LOGIN) {
        throw Errors.forbidden('Teacher accounts are temporarily unavailable');
      }
      // Return the name the user set in-app, not what Google currently shows
      const storedDisplayName = await this.repo.findDisplayNameByUserId(existing.id) ?? googleDisplayName;
      const appTokens = await this.issueTokens(existing, meta);
      logger.info({ userId: existing.id, role: existing.role }, 'Google SSO login');
      return { user: existing, tokens: appTokens, isNewUser: false, displayName: storedDisplayName };
    }

    // New user via Google SSO — blocked for students, same reasoning as
    // POST /auth/register/student: this is unmediated self-registration
    // with no age gate or consent step, and satisfies neither of the two
    // legitimate COPPA bases (parent consent, school provisioning). An
    // *existing* student's Google login above this point is unaffected —
    // this only blocks minting a brand-new student account this way.
    if (role === 'student') {
      throw Errors.forbidden(
        "Student accounts are set up by your teacher or school, not created directly. Ask your teacher for your class login."
      );
    }

    // Only 'teacher' remains at this point, so this is the new-teacher path.
    if (!env.ENABLE_TEACHER_LOGIN) {
      throw Errors.forbidden('Teacher accounts are temporarily unavailable');
    }

    // New user — create account with google_sub already set
    const user = await this.repo.createUser({
      email,
      passwordHash: null,
      role,
      googleSub,
    });

    await this.repo.createTeacher({ userId: user.id, displayName: googleDisplayName });

    const appTokens = await this.issueTokens(user, meta);
    logger.info({ userId: user.id, role }, 'Google SSO new user created');
    return { user, tokens: appTokens, isNewUser: true, displayName: googleDisplayName };
  }

  async login(
    input: LoginInput,
    meta: { userAgent?: string; ipAddress?: string }
  ): Promise<{ user: User; tokens: AuthTokens & { refreshToken: string } }> {
    const user = await this.repo.findUserByEmailWithPassword(input.email);

    if (!user) {
      // Constant-time comparison to prevent email enumeration via timing
      await bcrypt.compare(input.password, DUMMY_HASH);
      throw Errors.unauthorized('Invalid email or password');
    }

    // SSO-only accounts have no password hash — still do a dummy compare so
    // response timing doesn't reveal whether the account exists.
    if (!user.passwordHash) {
      await bcrypt.compare(input.password, DUMMY_HASH);
      throw Errors.unauthorized('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordValid) {
      throw Errors.unauthorized('Invalid email or password');
    }

    if (user.role === 'teacher' && !env.ENABLE_TEACHER_LOGIN) {
      throw Errors.forbidden('Teacher accounts are temporarily unavailable');
    }

    const tokens = await this.issueTokens(user, meta);
    return { user, tokens };
  }

  /** Names to pick from after a student types the class login code. */
  async classLoginRoster(code: string) {
    const roster = await this.repo.findClassLoginRoster(normalizeLoginCode(code));
    if (!roster) throw classCodeNotFound();
    return { ...roster, pictures: PICTURES };
  }

  /** Class code + student + their two pictures, in order. */
  async classLogin(
    input: { code: string; studentId: string; pictures: string[] },
    meta: { userAgent?: string; ipAddress?: string },
    now = new Date()
  ): Promise<{ user: User; tokens: AuthTokens & { refreshToken: string } }> {
    const wrongPictures = () => new AppError('PICTURE_LOGIN_FAILED', "Those aren't your pictures. Try again!", 401);
    const secret = pictureSecret(input.pictures);
    const code = normalizeLoginCode(input.code);
    const student = await this.repo.findClassLoginStudent(code, input.studentId);

    if (!student?.picturePasswordHash) {
      // Whether a class code works is public (the roster endpoint answers it),
      // and saying so lets a device left open when the teacher changed the
      // code ask for the new one instead of rejecting every kid's pictures.
      if (!student && !(await this.repo.isLoginCodeActive(code))) throw classCodeNotFound();
      // Same timing as a real check, so responses don't reveal who has a password.
      await bcrypt.compare(secret, DUMMY_HASH);
      throw wrongPictures();
    }

    const locked = (lockedUntil: Date | null) => {
      const until = lockedUntil && lockedUntil > now ? lockedUntil : null;
      const seconds = until ? Math.ceil((until.getTime() - now.getTime()) / 1000) : BASE_LOCK_SECONDS;
      const minutes = Math.ceil(seconds / 60);
      return new AppError(
        'PICTURE_LOGIN_LOCKED',
        `Too many tries. Ask your teacher, or try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
        429,
        { retryAfterSeconds: seconds }
      );
    };

    // Claim before comparing: the claim is what enforces the lockout, atomically.
    const claim = await this.repo.claimPictureLoginAttempt(student.studentId, now);
    if (!claim) {
      // A parallel request may have set (or lengthened) the lock after the read above.
      const lockedUntil = student.lockedUntil && student.lockedUntil > now
        ? student.lockedUntil
        : (await this.repo.findClassLoginStudent(code, input.studentId))?.lockedUntil ?? null;
      throw locked(lockedUntil);
    }

    if (!(await bcrypt.compare(secret, student.picturePasswordHash))) {
      // The wrong try that set the lock says so now, rather than "Try again!"
      // followed by a lockout on the next tap.
      if (claim.lockedUntil && claim.lockedUntil > now) throw locked(claim.lockedUntil);
      throw wrongPictures();
    }

    await this.repo.clearPictureLoginFailures(student.studentId);
    const user = await this.repo.findUserById(student.userId);
    if (!user) throw wrongPictures();
    const tokens = await this.issueTokens(user, meta);
    return { user, tokens };
  }

  async refreshTokens(
    refreshToken: string,
    meta: { userAgent?: string; ipAddress?: string }
  ): Promise<AuthTokens & { refreshToken: string }> {
    const tokenHash = this.hashToken(refreshToken);
    const record = await this.repo.findValidRefreshToken(tokenHash);

    if (!record) {
      throw Errors.unauthorized('Invalid or expired refresh token');
    }

    const user = await this.repo.findUserById(record.userId);
    if (!user) {
      throw Errors.unauthorized('User not found');
    }

    if (user.role === 'teacher' && !env.ENABLE_TEACHER_LOGIN) {
      // Revoke rather than leave it refreshable — a disabled teacher
      // session should die here, not keep extending itself.
      await this.repo.revokeRefreshToken(tokenHash);
      throw Errors.forbidden('Teacher accounts are temporarily unavailable');
    }

    // Rotate: revoke current, issue new
    await this.repo.revokeRefreshToken(tokenHash);
    return this.issueTokens(user, meta);
  }

  async getDisplayName(userId: string): Promise<string | null> {
    return this.repo.findDisplayNameByUserId(userId);
  }

  async updateDisplayName(userId: string, displayName: string): Promise<void> {
    await this.repo.updateUserDisplayName(userId, displayName);
  }

  async replacePassword(userId: string, password: string): Promise<void> {
    await this.repo.replacePasswordHash(userId, await bcrypt.hash(password, BCRYPT_ROUNDS));
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = this.hashToken(refreshToken);
    await this.repo.revokeRefreshToken(tokenHash);
  }

  private async issueTokens(
    user: User,
    meta: { userAgent?: string; ipAddress?: string } | undefined
  ): Promise<AuthTokens & { refreshToken: string }> {
    const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    // Include studentId in JWT so session endpoints can identify the student record
    if (user.role === 'student') {
      const student = await this.repo.findStudentByUserId(user.id);
      if (student) {
        payload.studentId = student.id;
        payload.isPremium = student.isPremium;
        payload.gradeLevel = student.gradeLevel;
      }
    }

    const accessToken = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRY,
      algorithm: 'HS256',
    } as jwt.SignOptions);

    // Derive expiresIn from the token itself so it always matches env.JWT_EXPIRY,
    // even if that value is changed from the "15m" default.
    const decoded = jwt.decode(accessToken) as { iat: number; exp: number };
    const expiresIn = decoded.exp - decoded.iat;

    // Generate a cryptographically random refresh token
    const rawRefreshToken = crypto.randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
    const tokenHash = this.hashToken(rawRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

    await this.repo.saveRefreshToken({
      userId: user.id,
      tokenHash,
      expiresAt,
      ...(meta?.userAgent && { userAgent: meta.userAgent }),
      ...(meta?.ipAddress && { ipAddress: meta.ipAddress }),
    });

    return {
      accessToken,
      expiresIn,
      refreshToken: rawRefreshToken,
    };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}
