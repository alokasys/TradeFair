import { beforeEach, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';

vi.mock('../../config/env.js', () => ({
  env: {
    JWT_SECRET: 'test-secret-at-least-32-characters-long',
    JWT_EXPIRY: '15m',
    GOOGLE_CLIENT_ID: 'test-client-id',
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    ENABLE_TEACHER_LOGIN: true,
  },
}));
vi.mock('../../lib/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

const mockGetToken = vi.fn();
const mockVerifyIdToken = vi.fn();
vi.mock('google-auth-library', () => ({
  // A regular function, not an arrow function — auth.service.ts calls this
  // with `new`, and arrow functions can't be constructors.
  OAuth2Client: vi.fn().mockImplementation(function MockOAuth2Client() {
    return { getToken: mockGetToken, verifyIdToken: mockVerifyIdToken };
  }),
}));

import { AuthService } from './auth.service.js';
import type { AuthRepository } from './auth.repository.js';
import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';

function makeRepo(overrides: Partial<AuthRepository> = {}): AuthRepository {
  return {
    findUserByEmail: vi.fn().mockResolvedValue(null),
    findUserByEmailWithPassword: vi.fn().mockResolvedValue(null),
    findUserById: vi.fn().mockResolvedValue(null),
    findUserByGoogleSub: vi.fn().mockResolvedValue(null),
    setGoogleSub: vi.fn().mockResolvedValue(undefined),
    findDisplayNameByUserId: vi.fn().mockResolvedValue(null),
    createUser: vi.fn(),
    createTeacher: vi.fn().mockResolvedValue(undefined),
    createParent: vi.fn().mockResolvedValue(undefined),
    createStudent: vi.fn().mockResolvedValue(undefined),
    findParentIdByUserId: vi.fn().mockResolvedValue('parent-1'),
    logCoppaEvent: vi.fn().mockResolvedValue(undefined),
    findStudentByUserId: vi.fn().mockResolvedValue(null),
    saveRefreshToken: vi.fn().mockResolvedValue(undefined),
    findValidRefreshToken: vi.fn().mockResolvedValue(null),
    revokeRefreshToken: vi.fn().mockResolvedValue(undefined),
    revokeAllUserRefreshTokens: vi.fn().mockResolvedValue(undefined),
    updateUserDisplayName: vi.fn().mockResolvedValue(undefined),
    replacePasswordHash: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as AuthRepository;
}

describe('AuthService.registerTeacher', () => {
  it('rejects a duplicate email', async () => {
    const repo = makeRepo({ findUserByEmail: vi.fn().mockResolvedValue({ id: 'u1' }) });
    const service = new AuthService(repo);

    await expect(
      service.registerTeacher({ email: 'a@b.com', password: 'pw', displayName: 'A' })
    ).rejects.toMatchObject({ statusCode: 409, message: 'An account with this email already exists' });
  });

  it('hashes the password before storing the user', async () => {
    const createUser = vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'teacher' });
    const repo = makeRepo({ createUser });
    const service = new AuthService(repo);

    await service.registerTeacher({ email: 'a@b.com', password: 'plaintext-pw', displayName: 'A' });

    expect(createUser.mock.calls[0]).toBeDefined();
    const call = createUser.mock.calls[0]![0];
    expect(call.passwordHash).not.toBe('plaintext-pw');
    expect(await bcrypt.compare('plaintext-pw', call.passwordHash)).toBe(true);
  });

  it('returns an expiresIn that matches the configured JWT_EXPIRY, not a hardcoded value', async () => {
    const repo = makeRepo({
      createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'teacher' }),
    });
    const service = new AuthService(repo);

    const { tokens } = await service.registerTeacher({
      email: 'a@b.com',
      password: 'pw',
      displayName: 'A',
    });

    expect(tokens.expiresIn).toBe(15 * 60);
  });

  it('rejects registration when ENABLE_TEACHER_LOGIN is false', async () => {
    const repo = makeRepo();
    const service = new AuthService(repo);

    env.ENABLE_TEACHER_LOGIN = false;
    try {
      await expect(
        service.registerTeacher({ email: 'a@b.com', password: 'pw', displayName: 'A' })
      ).rejects.toMatchObject({ statusCode: 403, message: 'Teacher accounts are temporarily unavailable' });
    } finally {
      env.ENABLE_TEACHER_LOGIN = true;
    }
  });
});

describe('AuthService.registerParent', () => {
  it('rejects a duplicate email', async () => {
    const repo = makeRepo({ findUserByEmail: vi.fn().mockResolvedValue({ id: 'u1' }) });
    const service = new AuthService(repo);

    await expect(
      service.registerParent(
        { email: 'a@b.com', password: 'pw', displayName: 'A' },
        { ipAddress: '127.0.0.1' }
      )
    ).rejects.toMatchObject({ statusCode: 409, message: 'An account with this email already exists' });
  });

  it('creates the parent record with the COPPA consent IP and logs a consent event', async () => {
    const createUser = vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'parent' });
    const repo = makeRepo({ createUser, findParentIdByUserId: vi.fn().mockResolvedValue('parent-1') });
    const service = new AuthService(repo);

    await service.registerParent(
      { email: 'a@b.com', password: 'pw', displayName: 'A' },
      { ipAddress: '10.0.0.1', userAgent: 'test-agent' }
    );

    expect(repo.createParent).toHaveBeenCalledWith({ userId: 'u1', coppaConsentIp: '10.0.0.1' });
    expect(repo.logCoppaEvent).toHaveBeenCalledWith({
      parentId: 'parent-1',
      eventType: 'consent_given',
      ipAddress: '10.0.0.1',
      userAgent: 'test-agent',
    });
  });

  it('omits userAgent from the COPPA event when not provided', async () => {
    const repo = makeRepo({ createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'parent' }) });
    const service = new AuthService(repo);

    await service.registerParent({ email: 'a@b.com', password: 'pw', displayName: 'A' }, { ipAddress: '10.0.0.1' });

    const call = (repo.logCoppaEvent as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(call).not.toHaveProperty('userAgent');
  });

  it('does not log a COPPA event when the parent record cannot be resolved', async () => {
    const repo = makeRepo({
      createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'parent' }),
      findParentIdByUserId: vi.fn().mockResolvedValue(null),
    });
    const service = new AuthService(repo);

    await service.registerParent({ email: 'a@b.com', password: 'pw', displayName: 'A' }, { ipAddress: '10.0.0.1' });

    expect(repo.logCoppaEvent).not.toHaveBeenCalled();
  });

  it('issues tokens for the new parent', async () => {
    const repo = makeRepo({ createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'parent' }) });
    const service = new AuthService(repo);

    const { tokens } = await service.registerParent(
      { email: 'a@b.com', password: 'pw', displayName: 'A' },
      { ipAddress: '10.0.0.1' }
    );

    expect(tokens.accessToken).toEqual(expect.any(String));
  });
});

describe('AuthService.createStudentRecord', () => {
  it('rejects a duplicate email', async () => {
    const repo = makeRepo({ findUserByEmail: vi.fn().mockResolvedValue({ id: 'u1' }) });
    const service = new AuthService(repo);

    await expect(
      service.createStudentRecord({ email: 'a@b.com', password: 'pw', displayName: 'A', gradeLevel: '3' })
    ).rejects.toMatchObject({ statusCode: 409, message: 'An account with this email already exists' });
  });

  it('creates the user and student records without issuing tokens', async () => {
    const createUser = vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'student' });
    const createStudent = vi.fn().mockResolvedValue('student-1');
    const repo = makeRepo({ createUser, createStudent });
    const service = new AuthService(repo);

    const result = await service.createStudentRecord({
      email: 'a@b.com',
      password: 'pw',
      displayName: 'A',
      gradeLevel: '3',
    });

    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'a@b.com', role: 'student' })
    );
    expect(createStudent).toHaveBeenCalledWith({ userId: 'u1', displayName: 'A', gradeLevel: '3' });
    expect(result).toEqual({ user: { id: 'u1', email: 'a@b.com', role: 'student' }, studentId: 'student-1' });
  });
});

describe('AuthService.registerStudent', () => {
  it('creates the student record and issues tokens', async () => {
    const repo = makeRepo({
      createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'student' }),
      createStudent: vi.fn().mockResolvedValue('student-1'),
    });
    const service = new AuthService(repo);

    const { user, tokens } = await service.registerStudent({
      email: 'a@b.com',
      password: 'pw',
      displayName: 'A',
      gradeLevel: '3',
    });

    expect(user.id).toBe('u1');
    expect(tokens.accessToken).toEqual(expect.any(String));
  });
});

describe('AuthService.registerChild', () => {
  const input = { parentName: 'Pat Lee', email: 'pat@example.com', password: 'plaintext-pw', childName: 'Mia', gradeLevel: '3' };
  const meta = { ipAddress: '10.0.0.1', userAgent: 'test-agent' };

  it('rejects an email that already has an account', async () => {
    const createFamilyAccount = vi.fn();
    const repo = makeRepo({ findUserByEmail: vi.fn().mockResolvedValue({ id: 'u1' }), createFamilyAccount });
    const service = new AuthService(repo);

    await expect(service.registerChild(input, meta)).rejects.toMatchObject({ statusCode: 409 });
    expect(createFamilyAccount).not.toHaveBeenCalled();
  });

  it('creates the account with the consent details and a hashed password, then signs the student in', async () => {
    const createFamilyAccount = vi.fn().mockResolvedValue({ id: 'u1', email: 'pat@example.com', role: 'student' });
    const findStudentByUserId = vi.fn().mockResolvedValue({ id: 'student-1', isPremium: false, gradeLevel: '3' });
    const service = new AuthService(makeRepo({ createFamilyAccount, findStudentByUserId }));

    const { user, tokens } = await service.registerChild(input, meta);

    const call = createFamilyAccount.mock.calls[0]![0];
    expect(call).toMatchObject({
      email: 'pat@example.com',
      childName: 'Mia',
      gradeLevel: '3',
      parentName: 'Pat Lee',
      ipAddress: '10.0.0.1',
      userAgent: 'test-agent',
    });
    expect(await bcrypt.compare('plaintext-pw', call.passwordHash)).toBe(true);
    expect(user.role).toBe('student');
    expect(tokens.accessToken).toEqual(expect.any(String));
  });

  it('turns a unique-email race into a 409, not a 500', async () => {
    const repo = makeRepo({ createFamilyAccount: vi.fn().mockRejectedValue(Object.assign(new Error('dup'), { code: '23505' })) });
    const service = new AuthService(repo);

    await expect(service.registerChild(input, meta)).rejects.toMatchObject({ statusCode: 409 });
  });

  it('passes other database errors through', async () => {
    const repo = makeRepo({ createFamilyAccount: vi.fn().mockRejectedValue(new Error('db down')) });
    const service = new AuthService(repo);

    await expect(service.registerChild(input, meta)).rejects.toThrow('db down');
  });
});

describe('AuthService.login', () => {
  let repo: AuthRepository;

  beforeEach(() => {
    repo = makeRepo();
  });

  it('rejects an unknown email without leaking that it does not exist, using a real bcrypt-shaped dummy hash for the timing-safe compare', async () => {
    const service = new AuthService(repo);
    const compareSpy = vi.spyOn(bcrypt, 'compare');

    await expect(
      service.login({ email: 'nobody@b.com', password: 'pw' }, { ipAddress: '127.0.0.1' })
    ).rejects.toMatchObject({ statusCode: 401, message: expect.stringContaining('Invalid email or password') });

    // A DUMMY_HASH that got mutated to "" would fail this bcrypt-format check.
    expect(compareSpy).toHaveBeenCalledWith('pw', expect.stringMatching(/^\$2b\$12\$/));
    compareSpy.mockRestore();
  });

  it('rejects SSO-only accounts (no password hash) the same way as a wrong password', async () => {
    repo = makeRepo({
      findUserByEmailWithPassword: vi.fn().mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        role: 'teacher',
        passwordHash: null,
      }),
    });
    const service = new AuthService(repo);

    await expect(
      service.login({ email: 'a@b.com', password: 'anything' }, { ipAddress: '127.0.0.1' })
    ).rejects.toMatchObject({ statusCode: 401, message: 'Invalid email or password' });
  });

  it('rejects a wrong password', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    repo = makeRepo({
      findUserByEmailWithPassword: vi.fn().mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        role: 'teacher',
        passwordHash,
      }),
    });
    const service = new AuthService(repo);

    await expect(
      service.login({ email: 'a@b.com', password: 'wrong-password' }, { ipAddress: '127.0.0.1' })
    ).rejects.toMatchObject({ statusCode: 401, message: 'Invalid email or password' });
  });

  it('logs in successfully with the correct password and issues tokens', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    repo = makeRepo({
      findUserByEmailWithPassword: vi.fn().mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        role: 'teacher',
        passwordHash,
      }),
    });
    const service = new AuthService(repo);

    const { user, tokens } = await service.login(
      { email: 'a@b.com', password: 'correct-password' },
      { ipAddress: '127.0.0.1' }
    );

    expect(user.id).toBe('u1');
    expect(tokens.accessToken).toEqual(expect.any(String));
    expect(tokens.refreshToken).toEqual(expect.any(String));
  });

  it('rejects a teacher login when ENABLE_TEACHER_LOGIN is false', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    repo = makeRepo({
      findUserByEmailWithPassword: vi.fn().mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        role: 'teacher',
        passwordHash,
      }),
    });
    const service = new AuthService(repo);

    env.ENABLE_TEACHER_LOGIN = false;
    try {
      await expect(
        service.login({ email: 'a@b.com', password: 'correct-password' }, { ipAddress: '127.0.0.1' })
      ).rejects.toMatchObject({ statusCode: 403, message: 'Teacher accounts are temporarily unavailable' });
    } finally {
      env.ENABLE_TEACHER_LOGIN = true;
    }
  });

  it('still allows student logins when ENABLE_TEACHER_LOGIN is false', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    repo = makeRepo({
      findUserByEmailWithPassword: vi.fn().mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        role: 'student',
        passwordHash,
      }),
    });
    const service = new AuthService(repo);

    env.ENABLE_TEACHER_LOGIN = false;
    try {
      const { user } = await service.login(
        { email: 'a@b.com', password: 'correct-password' },
        { ipAddress: '127.0.0.1' }
      );
      expect(user.id).toBe('u1');
    } finally {
      env.ENABLE_TEACHER_LOGIN = true;
    }
  });
});

describe('AuthService.googleLoginWithCode', () => {
  beforeEach(() => {
    mockGetToken.mockReset().mockResolvedValue({ tokens: { id_token: 'fake-id-token' } });
    mockVerifyIdToken.mockReset().mockResolvedValue({
      getPayload: () => ({
        email: 'newstudent@gmail.com',
        sub: 'google-sub-1',
        email_verified: true,
        name: 'Newstudent',
      }),
    });
  });

  it('blocks creating a brand-new student account — only teacher/school provisioning may do that', async () => {
    const repo = makeRepo(); // findUserByGoogleSub / findUserByEmail both resolve null: no existing account
    const service = new AuthService(repo);

    await expect(
      service.googleLoginWithCode('auth-code', 'https://app.example/callback', 'student', { ipAddress: '127.0.0.1' })
    ).rejects.toMatchObject({
      statusCode: 403,
      message: 'Student accounts are set up by your teacher or school, not created directly. Ask your teacher for your class login.',
    });

    expect(repo.createUser).not.toHaveBeenCalled();
    expect(repo.createStudent).not.toHaveBeenCalled();
  });

  it('still allows a brand-new teacher account (unaffected by the student block)', async () => {
    const repo = makeRepo({
      createUser: vi.fn().mockResolvedValue({ id: 'u-teacher', email: 'newteacher@gmail.com', role: 'teacher' }),
    });
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        email: 'newteacher@gmail.com',
        sub: 'google-sub-2',
        email_verified: true,
        name: 'New Teacher',
      }),
    });
    const service = new AuthService(repo);

    const result = await service.googleLoginWithCode(
      'auth-code', 'https://app.example/callback', 'teacher', { ipAddress: '127.0.0.1' }
    );

    expect(result.isNewUser).toBe(true);
    expect(repo.createTeacher).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u-teacher' }));
    expect(logger.info).toHaveBeenCalledWith(
      { userId: 'u-teacher', role: 'teacher' },
      'Google SSO new user created'
    );
  });

  it('rejects creating a brand-new teacher account when ENABLE_TEACHER_LOGIN is false', async () => {
    const repo = makeRepo();
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        email: 'newteacher@gmail.com',
        sub: 'google-sub-2',
        email_verified: true,
        name: 'New Teacher',
      }),
    });
    const service = new AuthService(repo);

    env.ENABLE_TEACHER_LOGIN = false;
    try {
      await expect(
        service.googleLoginWithCode('auth-code', 'https://app.example/callback', 'teacher', { ipAddress: '127.0.0.1' })
      ).rejects.toMatchObject({ statusCode: 403, message: 'Teacher accounts are temporarily unavailable' });
      expect(repo.createUser).not.toHaveBeenCalled();
    } finally {
      env.ENABLE_TEACHER_LOGIN = true;
    }
  });

  it('rejects an already-existing teacher logging in via Google when ENABLE_TEACHER_LOGIN is false', async () => {
    const repo = makeRepo({
      findUserByGoogleSub: vi.fn().mockResolvedValue({ id: 'u-existing', email: 'teacher@gmail.com', role: 'teacher' }),
    });
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'teacher@gmail.com', sub: 'google-sub-3', email_verified: true, name: 'A Teacher' }),
    });
    const service = new AuthService(repo);

    env.ENABLE_TEACHER_LOGIN = false;
    try {
      await expect(
        service.googleLoginWithCode('auth-code', 'https://app.example/callback', 'teacher', { ipAddress: '127.0.0.1' })
      ).rejects.toMatchObject({ statusCode: 403, message: 'Teacher accounts are temporarily unavailable' });
    } finally {
      env.ENABLE_TEACHER_LOGIN = true;
    }
  });

  it('lowercases the Google email before storing or matching it', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'MixedCase@Gmail.com', sub: 'sub-mixed', email_verified: true, name: 'A' }),
    });
    const createUser = vi.fn().mockResolvedValue({ id: 'u1', email: 'mixedcase@gmail.com', role: 'teacher' });
    const repo = makeRepo({ createUser });
    const service = new AuthService(repo);

    await service.googleLoginWithCode('code', 'https://app.example/callback', 'teacher', {});

    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'mixedcase@gmail.com' })
    );
  });

  it('derives a display name from the email local-part when Google supplies no name', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'someone@gmail.com', sub: 'sub-noname', email_verified: true }),
    });
    const repo = makeRepo({ createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'someone@gmail.com', role: 'teacher' }) });
    const service = new AuthService(repo);

    const result = await service.googleLoginWithCode('code', 'https://app.example/callback', 'teacher', {});

    expect(result.displayName).toBe('someone');
  });

  it('lets an already-existing student log in — the block only stops minting new accounts', async () => {
    const repo = makeRepo({
      findUserByGoogleSub: vi.fn().mockResolvedValue({ id: 'u-existing', email: 'student@gmail.com', role: 'student' }),
      findDisplayNameByUserId: vi.fn().mockResolvedValue('Existing Student'),
    });
    const service = new AuthService(repo);

    const result = await service.googleLoginWithCode(
      'auth-code', 'https://app.example/callback', 'student', { ipAddress: '127.0.0.1' }
    );

    expect(result.isNewUser).toBe(false);
    expect(result.user.id).toBe('u-existing');
    expect(result.displayName).toBe('Existing Student');
    expect(logger.info).toHaveBeenCalledWith({ userId: 'u-existing', role: 'student' }, 'Google SSO login');
  });

  it('falls back to the Google display name when no in-app display name is stored', async () => {
    const repo = makeRepo({
      findUserByGoogleSub: vi.fn().mockResolvedValue({ id: 'u-existing', email: 'student@gmail.com', role: 'student' }),
      findDisplayNameByUserId: vi.fn().mockResolvedValue(null),
    });
    const service = new AuthService(repo);

    const result = await service.googleLoginWithCode(
      'auth-code', 'https://app.example/callback', 'student', { ipAddress: '127.0.0.1' }
    );

    expect(result.displayName).toBe('Newstudent');
  });

  it('rejects when Google SSO is not configured', async () => {
    const originalId = env.GOOGLE_CLIENT_ID;
    const originalSecret = env.GOOGLE_CLIENT_SECRET;
    (env as { GOOGLE_CLIENT_ID: string }).GOOGLE_CLIENT_ID = '';
    try {
      const repo = makeRepo();
      const service = new AuthService(repo);

      await expect(
        service.googleLoginWithCode('auth-code', 'https://app.example/callback', 'teacher', {})
      ).rejects.toMatchObject({ statusCode: 400, message: 'Google SSO is not configured' });
    } finally {
      (env as { GOOGLE_CLIENT_ID: string }).GOOGLE_CLIENT_ID = originalId;
      (env as { GOOGLE_CLIENT_SECRET: string }).GOOGLE_CLIENT_SECRET = originalSecret;
    }
  });

  it('rejects when the authorization code exchange throws', async () => {
    const exchangeError = new Error('bad code');
    mockGetToken.mockRejectedValue(exchangeError);
    const repo = makeRepo();
    const service = new AuthService(repo);

    await expect(
      service.googleLoginWithCode('bad-code', 'https://app.example/callback', 'teacher', {})
    ).rejects.toMatchObject({ statusCode: 401, message: 'Failed to exchange Google authorization code' });
    expect(logger.warn).toHaveBeenCalledWith(
      { err: exchangeError, role: 'teacher', redirectUri: 'https://app.example/callback' },
      'Google code exchange failed'
    );
  });

  it('rejects when the code exchange succeeds but returns no id_token', async () => {
    mockGetToken.mockResolvedValue({ tokens: {} });
    const repo = makeRepo();
    const service = new AuthService(repo);

    await expect(
      service.googleLoginWithCode('code', 'https://app.example/callback', 'teacher', {})
    ).rejects.toMatchObject({ statusCode: 401, message: 'Failed to exchange Google authorization code' });
    expect(logger.warn).toHaveBeenCalledWith(
      { err: expect.objectContaining({ message: 'No id_token in response' }), role: 'teacher', redirectUri: 'https://app.example/callback' },
      'Google code exchange failed'
    );
  });

  it('forwards the PKCE code verifier when provided', async () => {
    const repo = makeRepo({ createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'newstudent@gmail.com', role: 'teacher' }) });
    const service = new AuthService(repo);

    await service.googleLoginWithCode(
      'auth-code', 'https://app.example/callback', 'teacher', {}, 'verifier-123'
    );

    expect(mockGetToken).toHaveBeenCalledWith({ code: 'auth-code', codeVerifier: 'verifier-123' });
  });

  it('calls getToken with the bare code when no verifier is provided', async () => {
    const repo = makeRepo({ createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'newstudent@gmail.com', role: 'teacher' }) });
    const service = new AuthService(repo);

    await service.googleLoginWithCode('auth-code', 'https://app.example/callback', 'teacher', {});

    expect(mockGetToken).toHaveBeenCalledWith('auth-code');
  });

  it('rejects when ID token verification throws', async () => {
    const verifyError = new Error('bad signature');
    mockVerifyIdToken.mockRejectedValue(verifyError);
    const repo = makeRepo();
    const service = new AuthService(repo);

    await expect(
      service.googleLoginWithCode('code', 'https://app.example/callback', 'teacher', {})
    ).rejects.toMatchObject({ statusCode: 401, message: 'Invalid Google ID token' });
    expect(logger.warn).toHaveBeenCalledWith(
      { err: verifyError, role: 'teacher' },
      'Google ID token verification failed'
    );
  });

  it('rejects when the token payload is missing email or sub', async () => {
    mockVerifyIdToken.mockResolvedValue({ getPayload: () => ({ email_verified: true }) });
    const repo = makeRepo();
    const service = new AuthService(repo);

    await expect(
      service.googleLoginWithCode('code', 'https://app.example/callback', 'teacher', {})
    ).rejects.toMatchObject({ statusCode: 401, message: 'Google token missing required claims' });
  });

  it('rejects when the Google email is not verified', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'a@b.com', sub: 'sub1', email_verified: false }),
    });
    const repo = makeRepo();
    const service = new AuthService(repo);

    await expect(
      service.googleLoginWithCode('code', 'https://app.example/callback', 'teacher', {})
    ).rejects.toMatchObject({ statusCode: 401, message: 'Google email is not verified' });
  });

  it('rejects when the OIDC nonce does not match', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'a@b.com', sub: 'sub1', email_verified: true, nonce: 'actual-nonce' }),
    });
    const repo = makeRepo();
    const service = new AuthService(repo);

    await expect(
      service.googleLoginWithCode(
        'code', 'https://app.example/callback', 'teacher', {}, undefined, 'expected-nonce'
      )
    ).rejects.toMatchObject({ statusCode: 401, message: 'Google ID token nonce mismatch' });
    expect(logger.warn).toHaveBeenCalledWith(
      { role: 'teacher', sub: 'sub1' },
      'Google ID token nonce mismatch'
    );
  });

  it('rejects when a nonce is expected but the token carries none at all', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'a@b.com', sub: 'sub1', email_verified: true }), // no `nonce` field
    });
    const repo = makeRepo();
    const service = new AuthService(repo);

    await expect(
      service.googleLoginWithCode(
        'code', 'https://app.example/callback', 'teacher', {}, undefined, 'expected-nonce'
      )
    ).rejects.toMatchObject({ statusCode: 401, message: 'Google ID token nonce mismatch' });
  });

  it('accepts a matching OIDC nonce', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'a@b.com', sub: 'sub1', email_verified: true, nonce: 'same-nonce', name: 'A' }),
    });
    const repo = makeRepo({ createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'teacher' }) });
    const service = new AuthService(repo);

    await expect(
      service.googleLoginWithCode('code', 'https://app.example/callback', 'teacher', {}, undefined, 'same-nonce')
    ).resolves.toMatchObject({ isNewUser: true });
  });

  it('links Google identity to an existing account found by email, not by sub', async () => {
    const setGoogleSub = vi.fn().mockResolvedValue(undefined);
    const repo = makeRepo({
      findUserByGoogleSub: vi.fn().mockResolvedValue(null),
      findUserByEmail: vi.fn().mockResolvedValue({ id: 'u-existing', email: 'newstudent@gmail.com', role: 'teacher' }),
      setGoogleSub,
      findDisplayNameByUserId: vi.fn().mockResolvedValue('Existing Name'),
    });
    const service = new AuthService(repo);

    const result = await service.googleLoginWithCode(
      'code', 'https://app.example/callback', 'teacher', {}
    );

    expect(setGoogleSub).toHaveBeenCalledWith('u-existing', 'google-sub-1');
    expect(result.isNewUser).toBe(false);
    expect(result.user.id).toBe('u-existing');
    expect(logger.info).toHaveBeenCalledWith(
      { userId: 'u-existing', role: 'teacher' },
      'Linked Google account to existing user'
    );
    expect(logger.info).toHaveBeenCalledWith(
      { userId: 'u-existing', role: 'teacher' },
      'Google SSO login'
    );
  });
});

describe('AuthService.refreshTokens', () => {
  it('rejects an invalid or expired refresh token', async () => {
    const repo = makeRepo({ findValidRefreshToken: vi.fn().mockResolvedValue(null) });
    const service = new AuthService(repo);

    await expect(
      service.refreshTokens('stale-token', { ipAddress: '127.0.0.1' })
    ).rejects.toMatchObject({ statusCode: 401, message: 'Invalid or expired refresh token' });
  });

  it('rotates the refresh token: revokes the old one and issues a new one', async () => {
    const repo = makeRepo({
      findValidRefreshToken: vi.fn().mockResolvedValue({ userId: 'u1' }),
      findUserById: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'teacher' }),
    });
    const service = new AuthService(repo);

    const tokens = await service.refreshTokens('valid-token', { ipAddress: '127.0.0.1' });

    expect(repo.revokeRefreshToken).toHaveBeenCalled();
    expect(tokens.refreshToken).toEqual(expect.any(String));
  });

  it('rejects when the token record references a user that no longer exists', async () => {
    const repo = makeRepo({
      findValidRefreshToken: vi.fn().mockResolvedValue({ userId: 'deleted-user' }),
      findUserById: vi.fn().mockResolvedValue(null),
    });
    const service = new AuthService(repo);

    await expect(
      service.refreshTokens('valid-token', { ipAddress: '127.0.0.1' })
    ).rejects.toMatchObject({ statusCode: 401, message: 'User not found' });
  });

  it('revokes and rejects a teacher refresh when ENABLE_TEACHER_LOGIN is false', async () => {
    const repo = makeRepo({
      findValidRefreshToken: vi.fn().mockResolvedValue({ userId: 'u1' }),
      findUserById: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'teacher' }),
    });
    const service = new AuthService(repo);

    env.ENABLE_TEACHER_LOGIN = false;
    try {
      await expect(
        service.refreshTokens('valid-token', { ipAddress: '127.0.0.1' })
      ).rejects.toMatchObject({ statusCode: 403, message: 'Teacher accounts are temporarily unavailable' });
      expect(repo.revokeRefreshToken).toHaveBeenCalled();
    } finally {
      env.ENABLE_TEACHER_LOGIN = true;
    }
  });

  it('still allows a student refresh when ENABLE_TEACHER_LOGIN is false', async () => {
    const repo = makeRepo({
      findValidRefreshToken: vi.fn().mockResolvedValue({ userId: 'u1' }),
      findUserById: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'student' }),
    });
    const service = new AuthService(repo);

    env.ENABLE_TEACHER_LOGIN = false;
    try {
      const tokens = await service.refreshTokens('valid-token', { ipAddress: '127.0.0.1' });
      expect(tokens.refreshToken).toEqual(expect.any(String));
    } finally {
      env.ENABLE_TEACHER_LOGIN = true;
    }
  });
});

describe('AuthService.updateDisplayName', () => {
  it('delegates to the repository', async () => {
    const repo = makeRepo();
    const service = new AuthService(repo);

    await service.updateDisplayName('u1', 'New Name');

    expect(repo.updateUserDisplayName).toHaveBeenCalledWith('u1', 'New Name');
  });
});

describe('AuthService.getDisplayName', () => {
  it('returns the display name from the repository', async () => {
    const repo = makeRepo({
      findDisplayNameByUserId: vi.fn().mockResolvedValue('Alice'),
    });
    const service = new AuthService(repo);

    const result = await service.getDisplayName('u1');
    expect(result).toBe('Alice');
    expect(repo.findDisplayNameByUserId).toHaveBeenCalledWith('u1');
  });

  it('returns null when no profile exists yet', async () => {
    const repo = makeRepo({
      findDisplayNameByUserId: vi.fn().mockResolvedValue(null),
    });
    const service = new AuthService(repo);

    const result = await service.getDisplayName('u-missing');
    expect(result).toBeNull();
  });
});

describe('AuthService.replacePassword', () => {
  it('hashes the password and delegates to the repository', async () => {
    const repo = makeRepo();
    const service = new AuthService(repo);

    await service.replacePassword('u1', 'new-password');

    expect(repo.replacePasswordHash).toHaveBeenCalledWith('u1', expect.any(String));
    const [callUser, callHash] = (repo.replacePasswordHash as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(callUser).toBe('u1');
    expect(callHash).toMatch(/^\$2[ab]\$/);
  });
});

describe('AuthService.logout', () => {
  it('revokes the hashed refresh token', async () => {
    const repo = makeRepo();
    const service = new AuthService(repo);

    await service.logout('some-refresh-token');

    expect(repo.revokeRefreshToken).toHaveBeenCalledWith(expect.any(String));
    const hashArg = (repo.revokeRefreshToken as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(hashArg).not.toBe('some-refresh-token'); // must be hashed, not the raw token
  });
});

describe('AuthService.issueTokens — student payload', () => {
  it('includes studentId and isPremium in the token payload for a student with a linked record', async () => {
    const repo = makeRepo({
      createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'student' }),
      createStudent: vi.fn().mockResolvedValue('student-1'),
      findStudentByUserId: vi.fn().mockResolvedValue({ id: 'student-1', isPremium: true }),
    });
    const service = new AuthService(repo);

    const { tokens } = await service.registerStudent({
      email: 'a@b.com',
      password: 'pw',
      displayName: 'A',
      gradeLevel: '3',
    });

    const jwt = await import('jsonwebtoken');
    const decoded = jwt.default.decode(tokens.accessToken) as { studentId?: string; isPremium?: boolean };
    expect(decoded.studentId).toBe('student-1');
    expect(decoded.isPremium).toBe(true);
  });

  it('includes gradeLevel in the token payload, read from the student record rather than the register input', async () => {
    const repo = makeRepo({
      createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'student' }),
      createStudent: vi.fn().mockResolvedValue('student-1'),
      findStudentByUserId: vi.fn().mockResolvedValue({ id: 'student-1', isPremium: false, gradeLevel: '4' }),
    });
    const service = new AuthService(repo);

    const { tokens } = await service.registerStudent({
      email: 'a@b.com',
      password: 'pw',
      displayName: 'A',
      gradeLevel: '3',
    });

    const jwt = await import('jsonwebtoken');
    const decoded = jwt.default.decode(tokens.accessToken) as { gradeLevel?: string };
    expect(decoded.gradeLevel).toBe('4');
  });

  it('omits studentId when no student record is linked yet', async () => {
    const repo = makeRepo({
      createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'student' }),
      createStudent: vi.fn().mockResolvedValue('student-1'),
      findStudentByUserId: vi.fn().mockResolvedValue(null),
    });
    const service = new AuthService(repo);

    const { tokens } = await service.registerStudent({
      email: 'a@b.com',
      password: 'pw',
      displayName: 'A',
      gradeLevel: '3',
    });

    const jwt = await import('jsonwebtoken');
    const decoded = jwt.default.decode(tokens.accessToken) as { studentId?: string };
    expect(decoded.studentId).toBeUndefined();
  });

  it('does not look up a student record for non-student roles', async () => {
    const findStudentByUserId = vi.fn().mockResolvedValue(null);
    const repo = makeRepo({
      createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'teacher' }),
      findStudentByUserId,
    });
    const service = new AuthService(repo);

    await service.registerTeacher({ email: 'a@b.com', password: 'pw', displayName: 'A' });

    expect(findStudentByUserId).not.toHaveBeenCalled();
  });

  it('includes userAgent and ipAddress on the saved refresh token when provided', async () => {
    const repo = makeRepo({ createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'teacher' }) });
    const service = new AuthService(repo);

    await service.registerParent(
      { email: 'a@b.com', password: 'pw', displayName: 'A' },
      { ipAddress: '10.0.0.1', userAgent: 'test-agent' }
    );

    expect(repo.saveRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1', userAgent: 'test-agent', ipAddress: '10.0.0.1' })
    );
  });

  it('sets the refresh token expiry roughly 30 days in the future', async () => {
    const repo = makeRepo({ createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'teacher' }) });
    const service = new AuthService(repo);

    await service.registerTeacher({ email: 'a@b.com', password: 'pw', displayName: 'A' });

    const call = (repo.saveRefreshToken as ReturnType<typeof vi.fn>).mock.calls[0]![0] as { expiresAt: Date };
    const daysFromNow = (call.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    expect(daysFromNow).toBeGreaterThan(29);
    expect(daysFromNow).toBeLessThan(31);
  });

  it('omits userAgent and ipAddress from the saved refresh token when meta is undefined', async () => {
    const repo = makeRepo({ createUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'teacher' }) });
    const service = new AuthService(repo);

    await service.registerTeacher({ email: 'a@b.com', password: 'pw', displayName: 'A' });

    const call = (repo.saveRefreshToken as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(call).not.toHaveProperty('userAgent');
    expect(call).not.toHaveProperty('ipAddress');
  });
});
