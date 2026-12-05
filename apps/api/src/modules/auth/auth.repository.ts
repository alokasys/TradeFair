/**
 * Auth repository — all database operations for the auth module.
 * Zero business logic here. Pure data access.
 */
import type { Pool } from 'pg';
import type { User, UserRole } from '@cognimesh/shared-types';
import { BASE_LOCK_SECONDS, LOCK_EVERY_N_FAILURES, MAX_LOCK_SECONDS } from './picture-password.js';

export interface CreateUserParams {
  email: string;
  passwordHash: string | null;
  role: UserRole;
  googleSub?: string;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

/**
 * SQL: the given teacher created student `s`'s login (V17). Only then may that
 * teacher's class reset it or offer it on picture sign-in. Any student can
 * join another class with its join code, and that class's teacher must not
 * get the account.
 */
export const loginCreatedBy = (teacherIdSql: string) => `s.provisioned_by_teacher_id = ${teacherIdSql}`;

export class AuthRepository {
  constructor(private readonly pool: Pool) {}

  async findUserByEmail(email: string): Promise<User | null> {
    const result = await this.pool.query<User & { password_hash: string }>(
      `SELECT id, email, role, created_at as "createdAt", deleted_at as "deletedAt"
       FROM users
       WHERE email = $1 AND deleted_at IS NULL`,
      [email.toLowerCase()]
    );
    return result.rows[0] ?? null;
  }

  async findUserByGoogleSub(googleSub: string): Promise<User | null> {
    const result = await this.pool.query<User>(
      `SELECT id, email, role, created_at as "createdAt", deleted_at as "deletedAt"
       FROM users
       WHERE google_sub = $1 AND deleted_at IS NULL`,
      [googleSub]
    );
    return result.rows[0] ?? null;
  }

  async setGoogleSub(userId: string, googleSub: string): Promise<void> {
    await this.pool.query(
      `UPDATE users SET google_sub = $2, updated_at = NOW() WHERE id = $1`,
      [userId, googleSub]
    );
  }

  /**
   * Returns the stored display name from whichever profile table the user belongs to.
   * Returns null if no profile row exists yet (should not happen in normal flow).
   */
  async findDisplayNameByUserId(userId: string): Promise<string | null> {
    const result = await this.pool.query<{ display_name: string }>(
      `SELECT display_name FROM students WHERE user_id = $1
       UNION ALL
       SELECT display_name FROM teachers WHERE user_id = $1
       LIMIT 1`,
      [userId]
    );
    return result.rows[0]?.display_name ?? null;
  }

  async findUserByEmailWithPassword(
    email: string
  ): Promise<(User & { passwordHash: string | null }) | null> {
    const result = await this.pool.query<User & { passwordHash: string | null }>(
      `SELECT id, email, role, password_hash as "passwordHash",
              created_at as "createdAt", deleted_at as "deletedAt"
       FROM users
       WHERE email = $1 AND deleted_at IS NULL`,
      [email.toLowerCase()]
    );
    return result.rows[0] ?? null;
  }

  async findUserById(id: string): Promise<User | null> {
    const result = await this.pool.query<User>(
      `SELECT id, email, role, created_at as "createdAt", deleted_at as "deletedAt"
       FROM users
       WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );
    return result.rows[0] ?? null;
  }

  async findStudentById(studentId: string): Promise<{ id: string; displayName: string; gradeLevel: string; parentId: string | null } | null> {
    const result = await this.pool.query<{ id: string; displayName: string; gradeLevel: string; parentId: string | null }>(
      `SELECT id, display_name as "displayName", grade_level as "gradeLevel", parent_id as "parentId"
       FROM students WHERE id = $1`,
      [studentId]
    );
    return result.rows[0] ?? null;
  }

  /** Returns the student ID for a given user ID (null if user is not a student). */
  async findStudentByUserId(
    userId: string
  ): Promise<{ id: string; isPremium: boolean; gradeLevel: string } | null> {
    const result = await this.pool.query<{ id: string; isPremium: boolean; gradeLevel: string }>(
      `SELECT id, is_premium as "isPremium", grade_level as "gradeLevel" FROM students WHERE user_id = $1`,
      [userId]
    );
    return result.rows[0] ?? null;
  }

  async createUser(params: CreateUserParams): Promise<User> {
    const result = await this.pool.query<User>(
      `INSERT INTO users (email, password_hash, role, google_sub)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, role, created_at as "createdAt", deleted_at as "deletedAt"`,
      [params.email.toLowerCase(), params.passwordHash, params.role, params.googleSub ?? null]
    );
    // Safe: INSERT INTO users always returns exactly one row
    return result.rows[0]!;
  }

  async createStudent(params: { userId: string; displayName: string; gradeLevel: string; provisionedByTeacherId?: string }): Promise<string> {
    const result = await this.pool.query<{ id: string }>(
      `INSERT INTO students (user_id, display_name, grade_level, provisioned_by_teacher_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [params.userId, params.displayName, params.gradeLevel, params.provisionedByTeacherId ?? null]
    );
    return result.rows[0]!.id;
  }

  async createTeacher(params: { userId: string; displayName: string; schoolId?: string }): Promise<string> {
    const result = await this.pool.query<{ id: string }>(
      `INSERT INTO teachers (user_id, display_name, school_id)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [params.userId, params.displayName, params.schoolId ?? null]
    );
    return result.rows[0]!.id;
  }

  async updateUserDisplayName(userId: string, displayName: string): Promise<void> {
    // Update in whichever profile table matches the user's role
    await this.pool.query(
      `UPDATE students SET display_name = $2 WHERE user_id = $1`,
      [userId, displayName]
    );
    await this.pool.query(
      `UPDATE teachers SET display_name = $2 WHERE user_id = $1`,
      [userId, displayName]
    );
  }

  async saveRefreshToken(params: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    userAgent?: string;
    ipAddress?: string;
  }): Promise<string> {
    const result = await this.pool.query<{ id: string }>(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [params.userId, params.tokenHash, params.expiresAt, params.userAgent ?? null, params.ipAddress ?? null]
    );
    return result.rows[0]!.id;
  }

  async findValidRefreshToken(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const result = await this.pool.query<RefreshTokenRecord>(
      `SELECT id, user_id as "userId", token_hash as "tokenHash",
              expires_at as "expiresAt", revoked_at as "revokedAt"
       FROM refresh_tokens
       WHERE token_hash = $1
         AND expires_at > NOW()
         AND revoked_at IS NULL`,
      [tokenHash]
    );
    return result.rows[0] ?? null;
  }

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    await this.pool.query(
      `UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1`,
      [tokenHash]
    );
  }

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await this.pool.query(
      `UPDATE refresh_tokens SET revoked_at = NOW()
       WHERE user_id = $1 AND revoked_at IS NULL`,
      [userId]
    );
  }

  /** Sets the hash and revokes every refresh token in one statement. Access tokens stay valid until they expire (15 min). */
  async replacePasswordHash(userId: string, passwordHash: string): Promise<void> {
    await this.pool.query(
      `WITH changed AS (UPDATE users SET password_hash = $2 WHERE id = $1)
       UPDATE refresh_tokens SET revoked_at = NOW()
       WHERE user_id = $1 AND revoked_at IS NULL`,
      [userId, passwordHash]
    );
  }

  async createParent(params: { userId: string; coppaConsentIp: string }): Promise<string> {
    const result = await this.pool.query<{ id: string }>(
      `INSERT INTO parents (user_id, coppa_consent_date, coppa_consent_ip)
       VALUES ($1, NOW(), $2::inet)
       RETURNING id`,
      [params.userId, params.coppaConsentIp]
    );
    return result.rows[0]!.id;
  }

  /**
   * One transaction, so a student account never exists without the parent
   * and consent record that make it lawful to hold (COPPA).
   */
  async createFamilyAccount(params: {
    email: string;
    passwordHash: string;
    childName: string;
    gradeLevel: string;
    parentName: string;
    ipAddress: string;
    userAgent?: string;
  }): Promise<User> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const user = (
        await client.query<User>(
          `INSERT INTO users (email, password_hash, role)
           VALUES ($1, $2, 'student')
           RETURNING id, email, role, created_at as "createdAt", deleted_at as "deletedAt"`,
          [params.email.toLowerCase(), params.passwordHash]
        )
      ).rows[0]!;
      const parentId = (
        await client.query<{ id: string }>(
          `INSERT INTO parents (display_name, coppa_consent_date, coppa_consent_ip)
           VALUES ($1, NOW(), $2::inet)
           RETURNING id`,
          [params.parentName, params.ipAddress]
        )
      ).rows[0]!.id;
      const studentId = (
        await client.query<{ id: string }>(
          `INSERT INTO students (user_id, display_name, grade_level, parent_id)
           VALUES ($1, $2, $3, $4)
           RETURNING id`,
          [user.id, params.childName, params.gradeLevel, parentId]
        )
      ).rows[0]!.id;
      await client.query(
        `INSERT INTO coppa_consent_log (parent_id, student_id, event_type, ip_address, user_agent)
         VALUES ($1, $2, 'consent_given', $3::inet, $4)`,
        [parentId, studentId, params.ipAddress, params.userAgent ?? null]
      );
      await client.query('COMMIT');
      return user;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async linkStudentToParent(parentId: string, studentId: string): Promise<void> {
    await this.pool.query(
      `UPDATE students SET parent_id = $1 WHERE id = $2`,
      [parentId, studentId]
    );
  }

  async findChildrenByParentUserId(parentUserId: string): Promise<Array<{ id: string; displayName: string; gradeLevel: string; xpTotal: number }>> {
    const result = await this.pool.query<{ id: string; displayName: string; gradeLevel: string; xpTotal: number }>(
      `SELECT s.id, s.display_name as "displayName", s.grade_level as "gradeLevel", s.xp_total as "xpTotal"
       FROM students s
       JOIN parents p ON p.id = s.parent_id
       JOIN users u ON u.id = p.user_id
       WHERE u.id = $1`,
      [parentUserId]
    );
    return result.rows;
  }

  async logCoppaEvent(params: { parentId: string; studentId?: string; eventType: string; ipAddress: string; userAgent?: string }): Promise<void> {
    await this.pool.query(
      `INSERT INTO coppa_consent_log (parent_id, student_id, event_type, ip_address, user_agent)
       VALUES ($1, $2, $3, $4::inet, $5)`,
      [params.parentId, params.studentId ?? null, params.eventType, params.ipAddress, params.userAgent ?? null]
    );
  }

  async findParentIdByUserId(userId: string): Promise<string | null> {
    const result = await this.pool.query<{ id: string }>(
      `SELECT id FROM parents WHERE user_id = $1`,
      [userId]
    );
    return result.rows[0]?.id ?? null;
  }

  /** Clean up expired tokens — call periodically (e.g. nightly cron). */
  async deleteExpiredTokens(): Promise<number> {
    const result = await this.pool.query(
      `DELETE FROM refresh_tokens WHERE expires_at < NOW() RETURNING id`
    );
    return result.rowCount ?? 0;
  }

  /**
   * A class's picture-login roster: only enrolled students whose teacher has
   * set a picture password. Null when the code matches no active classroom.
   */
  async isLoginCodeActive(loginCode: string): Promise<boolean> {
    const result = await this.pool.query(`SELECT 1 FROM classrooms WHERE login_code = $1 AND is_active = true`, [loginCode]);
    return (result.rowCount ?? 0) > 0;
  }

  async findClassLoginRoster(loginCode: string): Promise<{
    classroomName: string;
    students: Array<{ studentId: string; displayName: string; avatarId: string }>;
  } | null> {
    const classroom = await this.pool.query<{ id: string; name: string; teacherId: string }>(
      `SELECT id, name, teacher_id AS "teacherId" FROM classrooms WHERE login_code = $1 AND is_active = true`,
      [loginCode]
    );
    const row = classroom.rows[0];
    if (!row) return null;
    const students = await this.pool.query<{ studentId: string; displayName: string; avatarId: string }>(
      `SELECT s.id AS "studentId", s.display_name AS "displayName", s.avatar_id AS "avatarId"
       FROM class_enrollments ce
       JOIN students s ON s.id = ce.student_id
       WHERE ce.classroom_id = $1 AND ce.removed_at IS NULL
         AND s.picture_password_hash IS NOT NULL AND s.user_id IS NOT NULL
         AND ${loginCreatedBy('$2')}
       ORDER BY s.display_name ASC`,
      [row.id, row.teacherId]
    );
    return { classroomName: row.name, students: students.rows };
  }

  /** The student, only if enrolled in the active classroom with this login code. */
  async findClassLoginStudent(loginCode: string, studentId: string): Promise<{
    studentId: string;
    userId: string;
    picturePasswordHash: string | null;
    failures: number;
    lockedUntil: Date | null;
  } | null> {
    const result = await this.pool.query<{
      studentId: string; userId: string; picturePasswordHash: string | null; failures: number; lockedUntil: Date | null;
    }>(
      `SELECT s.id AS "studentId", s.user_id AS "userId",
              s.picture_password_hash AS "picturePasswordHash",
              s.picture_login_failures AS "failures",
              s.picture_login_locked_until AS "lockedUntil"
       FROM classrooms c
       JOIN class_enrollments ce ON ce.classroom_id = c.id AND ce.removed_at IS NULL
       JOIN students s ON s.id = ce.student_id
       WHERE c.login_code = $1 AND c.is_active = true AND s.id = $2 AND s.user_id IS NOT NULL
         AND ${loginCreatedBy('c.teacher_id')}`,
      [loginCode, studentId]
    );
    return result.rows[0] ?? null;
  }

  /**
   * Counts an attempt, and locks on every Nth, in one statement *before* the
   * password is checked. Concurrent attempts serialize on the row lock, so a
   * burst can't all pass the lock check before any failure is recorded.
   * Null when the student is currently locked (nothing is counted then);
   * otherwise the row's lock time after this attempt, which is in the future
   * only if this attempt was the Nth and set the lock.
   * A success afterwards clears the count with clearPictureLoginFailures.
   */
  async claimPictureLoginAttempt(studentId: string, now: Date): Promise<{ lockedUntil: Date | null } | null> {
    const result = await this.pool.query(
      `UPDATE students
       SET picture_login_failures = picture_login_failures + 1,
           picture_login_locked_until = CASE
             WHEN (picture_login_failures + 1) % $3 = 0
             THEN $2::timestamptz + LEAST(
               make_interval(secs => $4 * power(2, (picture_login_failures + 1) / $3 - 1)),
               make_interval(secs => $5))
             ELSE picture_login_locked_until
           END
       WHERE id = $1 AND (picture_login_locked_until IS NULL OR picture_login_locked_until <= $2)
       RETURNING picture_login_locked_until AS "lockedUntil"`,
      [studentId, now, LOCK_EVERY_N_FAILURES, BASE_LOCK_SECONDS, MAX_LOCK_SECONDS]
    );
    const row = result.rows[0] as { lockedUntil: Date | null } | undefined;
    return row ? { lockedUntil: row.lockedUntil } : null;
  }

  async clearPictureLoginFailures(studentId: string): Promise<void> {
    await this.pool.query(
      `UPDATE students SET picture_login_failures = 0, picture_login_locked_until = NULL WHERE id = $1`,
      [studentId]
    );
  }
}
