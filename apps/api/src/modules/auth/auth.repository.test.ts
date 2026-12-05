/**
 * auth.repository.test.ts — Unit tests for AuthRepository with mocked pg Pool.
 */
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import type { Pool } from 'pg';
import { AuthRepository } from './auth.repository.js';

type MockPool = { query: Mock };

function createMockPool(): MockPool {
  return { query: vi.fn() };
}

describe('AuthRepository', () => {
  let pool: MockPool;
  let repo: AuthRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    pool = createMockPool();
    repo = new AuthRepository(pool as unknown as Pool);
  });

  describe('findUserByEmail', () => {
    it('returns user when found', async () => {
      const user = { id: 'u1', email: 'alice@example.com', role: 'student', createdAt: new Date(), deletedAt: null };
      pool.query.mockResolvedValue({ rows: [user] });

      const result = await repo.findUserByEmail('Alice@Example.com');
      expect(result).toEqual(user);
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), ['alice@example.com']);
    });

    it('returns null when not found', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findUserByEmail('missing@example.com');
      expect(result).toBeNull();
    });

    it('excludes soft-deleted users', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      await repo.findUserByEmail('deleted@example.com');
      expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('deleted_at IS NULL'), expect.any(Array));
    });
  });

  describe('findUserByGoogleSub', () => {
    it('returns user when found', async () => {
      const user = { id: 'u2', email: 'google@example.com', role: 'student', createdAt: new Date(), deletedAt: null };
      pool.query.mockResolvedValue({ rows: [user] });

      const result = await repo.findUserByGoogleSub('google-sub-123');
      expect(result).toEqual(user);
    });

    it('returns null when not found', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findUserByGoogleSub('missing-sub');
      expect(result).toBeNull();
    });
  });

  describe('setGoogleSub', () => {
    it('updates the google_sub for a user', async () => {
      pool.query.mockResolvedValue({});
      await repo.setGoogleSub('u1', 'google-sub-123');
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), ['u1', 'google-sub-123']);
    });
  });

  describe('findDisplayNameByUserId', () => {
    it('returns display name from students table', async () => {
      pool.query.mockResolvedValue({ rows: [{ display_name: 'Alice' }] });
      const result = await repo.findDisplayNameByUserId('u1');
      expect(result).toBe('Alice');
    });

    it('returns display name from teachers table', async () => {
      pool.query.mockResolvedValue({ rows: [{ display_name: 'Mr Smith' }] });
      const result = await repo.findDisplayNameByUserId('t1');
      expect(result).toBe('Mr Smith');
    });

    it('returns null when no profile exists', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findDisplayNameByUserId('u-missing');
      expect(result).toBeNull();
    });
  });

  describe('findUserByEmailWithPassword', () => {
    it('returns user with password hash when found', async () => {
      const user = { id: 'u1', email: 'alice@example.com', role: 'student', passwordHash: '$2a$10$hash', createdAt: new Date(), deletedAt: null };
      pool.query.mockResolvedValue({ rows: [user] });

      const result = await repo.findUserByEmailWithPassword('alice@example.com');
      expect(result).toEqual(user);
    });

    it('returns null when not found', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findUserByEmailWithPassword('missing@example.com');
      expect(result).toBeNull();
    });
  });

  describe('findUserById', () => {
    it('returns user when found', async () => {
      const user = { id: 'u1', email: 'alice@example.com', role: 'student', createdAt: new Date(), deletedAt: null };
      pool.query.mockResolvedValue({ rows: [user] });

      const result = await repo.findUserById('u1');
      expect(result).toEqual(user);
    });

    it('returns null when not found', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findUserById('u-missing');
      expect(result).toBeNull();
    });
  });

  describe('findStudentById', () => {
    it('returns student when found', async () => {
      const student = { id: 's1', displayName: 'Alice', gradeLevel: '3', parentId: null };
      pool.query.mockResolvedValue({ rows: [student] });

      const result = await repo.findStudentById('s1');
      expect(result).toEqual(student);
    });

    it('returns null when not found', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findStudentById('s-missing');
      expect(result).toBeNull();
    });

    it('includes parentId when set', async () => {
      const student = { id: 's1', displayName: 'Alice', gradeLevel: '3', parentId: 'p1' };
      pool.query.mockResolvedValue({ rows: [student] });

      const result = await repo.findStudentById('s1');
      expect(result?.parentId).toBe('p1');
    });
  });

  describe('findStudentByUserId', () => {
    it('returns student profile when found', async () => {
      const student = { id: 's1', isPremium: true, gradeLevel: '3' };
      pool.query.mockResolvedValue({ rows: [student] });

      const result = await repo.findStudentByUserId('u1');
      expect(result).toEqual(student);
    });

    it('returns null when user is not a student', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findStudentByUserId('teacher-u1');
      expect(result).toBeNull();
    });
  });

  describe('createUser', () => {
    it('creates a user with password hash', async () => {
      const user = { id: 'u1', email: 'alice@example.com', role: 'student', createdAt: new Date(), deletedAt: null };
      pool.query.mockResolvedValue({ rows: [user] });

      const result = await repo.createUser({ email: 'Alice@Example.com', passwordHash: '$2a$10$hash', role: 'student' });
      expect(result).toEqual(user);
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), ['alice@example.com', '$2a$10$hash', 'student', null]);
    });

    it('creates a user with google sub', async () => {
      const user = { id: 'u2', email: 'google@example.com', role: 'student', createdAt: new Date(), deletedAt: null };
      pool.query.mockResolvedValue({ rows: [user] });

      await repo.createUser({ email: 'google@example.com', passwordHash: null, role: 'student', googleSub: 'sub-123' });
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), expect.arrayContaining(['sub-123']));
    });

    it('normalizes email to lowercase', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      await repo.createUser({ email: 'UPPER@EXAMPLE.COM', passwordHash: null, role: 'teacher' });
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), expect.arrayContaining(['upper@example.com']));
    });
  });

  describe('createStudent', () => {
    it('creates a student profile', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 's1' }] });

      const result = await repo.createStudent({ userId: 'u1', displayName: 'Alice', gradeLevel: '3' });
      expect(result).toBe('s1');
    });

    it('includes provisionedByTeacherId when provided', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 's2' }] });

      await repo.createStudent({ userId: 'u2', displayName: 'Bob', gradeLevel: '4', provisionedByTeacherId: 't1' });
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), expect.arrayContaining(['t1']));
    });

    it('passes null for provisionedByTeacherId when omitted', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 's3' }] });

      await repo.createStudent({ userId: 'u3', displayName: 'Charlie', gradeLevel: '1' });
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), expect.arrayContaining([null]));
    });
  });

  describe('createTeacher', () => {
    it('creates a teacher profile', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 't1' }] });

      const result = await repo.createTeacher({ userId: 'u1', displayName: 'Mr Smith' });
      expect(result).toBe('t1');
    });

    it('includes schoolId when provided', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 't2' }] });

      await repo.createTeacher({ userId: 'u2', displayName: 'Ms Jones', schoolId: 'school-1' });
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), expect.arrayContaining(['school-1']));
    });

    it('passes null for schoolId when omitted', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 't3' }] });

      await repo.createTeacher({ userId: 'u3', displayName: 'Dr Brown' });
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), expect.arrayContaining([null]));
    });
  });

  describe('updateUserDisplayName', () => {
    it('updates display name in both students and teachers tables', async () => {
      pool.query.mockResolvedValue({});

      await repo.updateUserDisplayName('u1', 'New Name');
      expect(pool.query).toHaveBeenCalledTimes(2);
      expect(pool.query).toHaveBeenNthCalledWith(1, expect.any(String), ['u1', 'New Name']);
      expect(pool.query).toHaveBeenNthCalledWith(2, expect.any(String), ['u1', 'New Name']);
    });
  });

  describe('saveRefreshToken', () => {
    it('saves a refresh token', async () => {
      const expiresAt = new Date(Date.now() + 86400000);
      pool.query.mockResolvedValue({ rows: [{ id: 'rt1' }] });

      const result = await repo.saveRefreshToken({ userId: 'u1', tokenHash: 'hash-123', expiresAt });
      expect(result).toBe('rt1');
    });

    it('saves user agent and ip address when provided', async () => {
      const expiresAt = new Date(Date.now() + 86400000);
      pool.query.mockResolvedValue({ rows: [{ id: 'rt2' }] });

      await repo.saveRefreshToken({
        userId: 'u1',
        tokenHash: 'hash-456',
        expiresAt,
        userAgent: 'Mozilla/5.0',
        ipAddress: '127.0.0.1',
      });
      expect(pool.query).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining(['u1', 'hash-456', expiresAt, 'Mozilla/5.0', '127.0.0.1'])
      );
    });

    it('passes null for optional fields when omitted', async () => {
      const expiresAt = new Date(Date.now() + 86400000);
      pool.query.mockResolvedValue({ rows: [{ id: 'rt3' }] });

      await repo.saveRefreshToken({ userId: 'u1', tokenHash: 'hash-789', expiresAt });
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), expect.arrayContaining([null, null]));
    });
  });

  describe('findValidRefreshToken', () => {
    it('returns token when valid', async () => {
      const token = { id: 'rt1', userId: 'u1', tokenHash: 'hash-123', expiresAt: new Date(Date.now() + 86400000), revokedAt: null };
      pool.query.mockResolvedValue({ rows: [token] });

      const result = await repo.findValidRefreshToken('hash-123');
      expect(result).toEqual(token);
    });

    it('returns null when token is expired', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findValidRefreshToken('expired-hash');
      expect(result).toBeNull();
    });

    it('returns null when token is revoked', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findValidRefreshToken('revoked-hash');
      expect(result).toBeNull();
    });
  });

  describe('revokeRefreshToken', () => {
    it('revokes a single token', async () => {
      pool.query.mockResolvedValue({});
      await repo.revokeRefreshToken('hash-123');
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), ['hash-123']);
    });
  });

  describe('revokeAllUserRefreshTokens', () => {
    it('revokes all non-revoked tokens for a user', async () => {
      pool.query.mockResolvedValue({});
      await repo.revokeAllUserRefreshTokens('u1');
      expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('user_id'), ['u1']);
    });
  });

  describe('replacePasswordHash', () => {
    it('replaces password hash and revokes all refresh tokens', async () => {
      pool.query.mockResolvedValue({});
      await repo.replacePasswordHash('u1', '$2a$10$new-hash');
      expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('password_hash'), expect.arrayContaining(['u1', '$2a$10$new-hash']));
    });
  });

  describe('createParent', () => {
    it('creates a parent profile', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 'p1' }] });

      const result = await repo.createParent({ userId: 'u1', coppaConsentIp: '127.0.0.1' });
      expect(result).toBe('p1');
    });
  });

  describe('linkStudentToParent', () => {
    it('links a student to a parent', async () => {
      pool.query.mockResolvedValue({});
      await repo.linkStudentToParent('p1', 's1');
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), ['p1', 's1']);
    });
  });

  describe('findChildrenByParentUserId', () => {
    it('returns children for a parent', async () => {
      const children = [
        { id: 's1', displayName: 'Alice', gradeLevel: '3', xpTotal: 100 },
        { id: 's2', displayName: 'Bob', gradeLevel: '4', xpTotal: 50 },
      ];
      pool.query.mockResolvedValue({ rows: children });

      const result = await repo.findChildrenByParentUserId('parent-user-1');
      expect(result).toEqual(children);
    });

    it('returns empty array when no children', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findChildrenByParentUserId('parent-user-1');
      expect(result).toEqual([]);
    });
  });

  describe('logCoppaEvent', () => {
    it('logs a COPPA event', async () => {
      pool.query.mockResolvedValue({});
      await repo.logCoppaEvent({ parentId: 'p1', eventType: 'consent_given', ipAddress: '127.0.0.1' });
      expect(pool.query).toHaveBeenCalled();
    });

    it('includes student id when provided', async () => {
      pool.query.mockResolvedValue({});
      await repo.logCoppaEvent({ parentId: 'p1', studentId: 's1', eventType: 'consent_given', ipAddress: '127.0.0.1' });
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), expect.arrayContaining(['s1']));
    });

    it('includes user agent when provided', async () => {
      pool.query.mockResolvedValue({});
      await repo.logCoppaEvent({
        parentId: 'p1',
        eventType: 'consent_given',
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0',
      });
      expect(pool.query).toHaveBeenCalledWith(expect.any(String), expect.arrayContaining(['Mozilla/5.0']));
    });
  });

  describe('findParentIdByUserId', () => {
    it('returns parent id when found', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 'p1' }] });
      const result = await repo.findParentIdByUserId('u1');
      expect(result).toBe('p1');
    });

    it('returns null when not found', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findParentIdByUserId('u-missing');
      expect(result).toBeNull();
    });
  });

  describe('deleteExpiredTokens', () => {
    it('deletes expired tokens and returns count', async () => {
      pool.query.mockResolvedValue({ rowCount: 3 });
      const result = await repo.deleteExpiredTokens();
      expect(result).toBe(3);
    });

    it('returns zero when no expired tokens', async () => {
      pool.query.mockResolvedValue({ rowCount: 0 });
      const result = await repo.deleteExpiredTokens();
      expect(result).toBe(0);
    });
  });

  describe('isLoginCodeActive', () => {
    it('returns true when code is active', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });
      const result = await repo.isLoginCodeActive('ABC123');
      expect(result).toBe(true);
    });

    it('returns false when code does not exist', async () => {
      pool.query.mockResolvedValue({ rowCount: 0 });
      const result = await repo.isLoginCodeActive('INVALID');
      expect(result).toBe(false);
    });

    it('returns false when classroom is inactive', async () => {
      pool.query.mockResolvedValue({ rowCount: 0 });
      const result = await repo.isLoginCodeActive('INACTIVE');
      expect(result).toBe(false);
    });
  });

  describe('findClassLoginRoster', () => {
    it('returns null when no classroom matches', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findClassLoginRoster('INVALID');
      expect(result).toBeNull();
    });

    it('returns classroom name and students', async () => {
      const classroomRow = { id: 'c1', name: 'Grade 3-A', teacherId: 't1' };
      const students = [
        { studentId: 's1', displayName: 'Alice', avatarId: 'avatar-1' },
        { studentId: 's2', displayName: 'Bob', avatarId: 'avatar-2' },
      ];
      pool.query.mockResolvedValueOnce({ rows: [classroomRow] }).mockResolvedValueOnce({ rows: students });

      const result = await repo.findClassLoginRoster('ABC123');
      expect(result).toEqual({ classroomName: 'Grade 3-A', students });
      expect(pool.query).toHaveBeenCalledTimes(2);
    });

    it('returns empty student list when no students have picture passwords', async () => {
      const classroomRow = { id: 'c2', name: 'Grade 4-B', teacherId: 't2' };
      pool.query.mockResolvedValueOnce({ rows: [classroomRow] }).mockResolvedValueOnce({ rows: [] });

      const result = await repo.findClassLoginRoster('DEF456');
      expect(result).toEqual({ classroomName: 'Grade 4-B', students: [] });
    });
  });

  describe('findClassLoginStudent', () => {
    it('returns null when student is not in class', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await repo.findClassLoginStudent('ABC123', 's-missing');
      expect(result).toBeNull();
    });

    it('returns student with lock info', async () => {
      const student = {
        studentId: 's1',
        userId: 'u1',
        picturePasswordHash: '$2a$10$hash',
        failures: 0,
        lockedUntil: null,
      };
      pool.query.mockResolvedValue({ rows: [student] });

      const result = await repo.findClassLoginStudent('ABC123', 's1');
      expect(result).toEqual(student);
    });

    it('returns student with active lock', async () => {
      const lockedUntil = new Date(Date.now() + 300000);
      const student = {
        studentId: 's2',
        userId: 'u2',
        picturePasswordHash: '$2a$10$hash',
        failures: 5,
        lockedUntil,
      };
      pool.query.mockResolvedValue({ rows: [student] });

      const result = await repo.findClassLoginStudent('DEF456', 's2');
      expect(result?.lockedUntil).toEqual(lockedUntil);
    });
  });

  describe('claimPictureLoginAttempt', () => {
    it('returns null when student is currently locked', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.claimPictureLoginAttempt('s1', new Date());
      expect(result).toBeNull();
    });

    it('returns lock info when attempt is recorded', async () => {
      pool.query.mockResolvedValue({ rows: [{ lockedUntil: null }] });

      const result = await repo.claimPictureLoginAttempt('s1', new Date());
      expect(result).toEqual({ lockedUntil: null });
    });

    it('sets lock when threshold is reached', async () => {
      const lockedUntil = new Date(Date.now() + 60000);
      pool.query.mockResolvedValue({ rows: [{ lockedUntil }] });

      const result = await repo.claimPictureLoginAttempt('s1', new Date());
      expect(result?.lockedUntil).toEqual(lockedUntil);
    });
  });

  describe('clearPictureLoginFailures', () => {
    it('clears failures and lock', async () => {
      pool.query.mockResolvedValue({});
      await repo.clearPictureLoginFailures('s1');
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('picture_login_failures'),
        ['s1']
      );
    });
  });
});
