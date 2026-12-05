import { describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';

vi.mock('../../config/env.js', () => ({
  env: { JWT_SECRET: 'test-secret-at-least-32-characters-long', JWT_EXPIRY: '15m', ENABLE_TEACHER_LOGIN: true },
}));
vi.mock('../../lib/logger.js', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

import { AuthService } from './auth.service.js';
import type { AuthRepository } from './auth.repository.js';

const NOW = new Date('2026-10-25T12:00:00Z');
const STUDENT_ID = '11111111-1111-4111-8111-111111111111';
const USER = { id: 'user-1', email: 'roster-x@cognimesh.local', role: 'student', createdAt: NOW, deletedAt: null };
const RIGHT = ['lion', 'frog'];
const hashOf = (pics: string[]) => bcrypt.hashSync(pics.join(','), 4);

function setup(student: Record<string, unknown> | null, overrides: Partial<Record<keyof AuthRepository, unknown>> = {}) {
  const repo = {
    findClassLoginStudent: vi.fn().mockResolvedValue(student),
    claimPictureLoginAttempt: vi.fn().mockResolvedValue({ lockedUntil: null }),
    clearPictureLoginFailures: vi.fn().mockResolvedValue(undefined),
    findUserById: vi.fn().mockResolvedValue(USER),
    findStudentByUserId: vi.fn().mockResolvedValue({ id: STUDENT_ID, isPremium: false, gradeLevel: 'K' }),
    saveRefreshToken: vi.fn().mockResolvedValue(undefined),
    findClassLoginRoster: vi.fn(),
    isLoginCodeActive: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
  return { repo, service: new AuthService(repo as unknown as AuthRepository) };
}

const student = (extra: Record<string, unknown> = {}) => ({
  studentId: STUDENT_ID, userId: 'user-1', picturePasswordHash: hashOf(RIGHT), failures: 0, lockedUntil: null, ...extra,
});
const login = (service: AuthService, pictures = RIGHT, code = 'abc 123') =>
  service.classLogin({ code, studentId: STUDENT_ID, pictures }, {}, NOW);

describe('AuthService.classLoginRoster', () => {
  it('looks the code up normalized and returns the picture catalog', async () => {
    const { repo, service } = setup(null, {
      findClassLoginRoster: vi.fn().mockResolvedValue({ classroomName: 'Room K', students: [] }),
    });
    const result = await service.classLoginRoster(' abc 123 ');
    expect(repo.findClassLoginRoster).toHaveBeenCalledWith('ABC123');
    expect(result.classroomName).toBe('Room K');
    expect(result.pictures).toHaveLength(16);
  });

  it('404s an unknown or disabled code', async () => {
    const { service } = setup(null, { findClassLoginRoster: vi.fn().mockResolvedValue(null) });
    await expect(service.classLoginRoster('NOPE99')).rejects.toMatchObject({ statusCode: 404, code: 'CLASS_CODE_NOT_FOUND' });
  });
});

describe('AuthService.classLogin', () => {
  it('logs in with the right pictures, claiming the attempt first and clearing it after', async () => {
    const { repo, service } = setup(student());
    const { tokens } = await login(service);
    expect(tokens.accessToken).toBeTruthy();
    expect(repo.findClassLoginStudent).toHaveBeenCalledWith('ABC123', STUDENT_ID);
    expect(repo.claimPictureLoginAttempt).toHaveBeenCalledWith(STUDENT_ID, NOW);
    expect(repo.clearPictureLoginFailures).toHaveBeenCalledWith(STUDENT_ID);
  });

  it('rejects the right pictures in the wrong order; the claimed attempt stays counted', async () => {
    const { repo, service } = setup(student());
    await expect(login(service, ['frog', 'lion'])).rejects.toMatchObject({ statusCode: 401, code: 'PICTURE_LOGIN_FAILED' });
    expect(repo.claimPictureLoginAttempt).toHaveBeenCalledTimes(1);
    expect(repo.clearPictureLoginFailures).not.toHaveBeenCalled();
  });

  it('refuses even the right pictures when the attempt cannot be claimed (locked), and never checks them', async () => {
    const lockedUntil = new Date(NOW.getTime() + 10 * 60 * 1000);
    const { repo, service } = setup(student({ failures: 5, lockedUntil }), {
      claimPictureLoginAttempt: vi.fn().mockResolvedValue(null),
    });
    await expect(login(service)).rejects.toMatchObject({
      statusCode: 429, code: 'PICTURE_LOGIN_LOCKED', details: { retryAfterSeconds: 600 },
    });
    expect(repo.clearPictureLoginFailures).not.toHaveBeenCalled();
  });

  it('still reports a lock when it was set by a parallel request after this one read the student', async () => {
    const { service } = setup(student({ lockedUntil: null }), { claimPictureLoginAttempt: vi.fn().mockResolvedValue(null) });
    await expect(login(service)).rejects.toMatchObject({ statusCode: 429, details: { retryAfterSeconds: 900 } });
  });

  it('says "locked" on the wrong try that set the lock, not "try again"', async () => {
    const lockedUntil = new Date(NOW.getTime() + 15 * 60 * 1000);
    const { service } = setup(student({ failures: 4 }), { claimPictureLoginAttempt: vi.fn().mockResolvedValue({ lockedUntil }) });
    await expect(login(service, ['frog', 'lion'])).rejects.toMatchObject({
      statusCode: 429, code: 'PICTURE_LOGIN_LOCKED', details: { retryAfterSeconds: 900 },
    });
  });

  it('still logs in when the try that would have set the lock has the right pictures', async () => {
    const lockedUntil = new Date(NOW.getTime() + 15 * 60 * 1000);
    const { repo, service } = setup(student({ failures: 4 }), { claimPictureLoginAttempt: vi.fn().mockResolvedValue({ lockedUntil }) });
    const { tokens } = await login(service);
    expect(tokens.accessToken).toBeTruthy();
    expect(repo.clearPictureLoginFailures).toHaveBeenCalledWith(STUDENT_ID);
  });

  it('ignores an old, expired lock on a wrong try', async () => {
    const { service } = setup(student(), {
      claimPictureLoginAttempt: vi.fn().mockResolvedValue({ lockedUntil: new Date(NOW.getTime() - 60_000) }),
    });
    await expect(login(service, ['frog', 'lion'])).rejects.toMatchObject({ statusCode: 401, code: 'PICTURE_LOGIN_FAILED' });
  });

  it('gives the same 401 for a student not in that class, claiming nothing', async () => {
    const { repo, service } = setup(null);
    await expect(login(service)).rejects.toMatchObject({ statusCode: 401, code: 'PICTURE_LOGIN_FAILED' });
    expect(repo.isLoginCodeActive).toHaveBeenCalledWith('ABC123');
    expect(repo.claimPictureLoginAttempt).not.toHaveBeenCalled();
  });

  it('says the class code is gone (404) when the teacher changed or turned it off, so the device can ask again', async () => {
    const { repo, service } = setup(null, { isLoginCodeActive: vi.fn().mockResolvedValue(false) });
    await expect(login(service)).rejects.toMatchObject({ statusCode: 404, code: 'CLASS_CODE_NOT_FOUND' });
    expect(repo.claimPictureLoginAttempt).not.toHaveBeenCalled();
  });

  it('reports the real, longer lock a parallel request set after this one read the student', async () => {
    const lockedUntil = new Date(NOW.getTime() + 30 * 60 * 1000);
    const { service } = setup(student({ lockedUntil: null }), {
      findClassLoginStudent: vi.fn()
        .mockResolvedValueOnce(student({ lockedUntil: null }))
        .mockResolvedValueOnce(student({ failures: 10, lockedUntil })),
      claimPictureLoginAttempt: vi.fn().mockResolvedValue(null),
    });
    await expect(login(service)).rejects.toMatchObject({ statusCode: 429, details: { retryAfterSeconds: 1800 } });
  });

  it('gives the same 401 for a student whose teacher never set pictures', async () => {
    const { service } = setup(student({ picturePasswordHash: null }));
    await expect(login(service)).rejects.toMatchObject({ statusCode: 401, code: 'PICTURE_LOGIN_FAILED' });
  });

  it('refuses a deleted account even with the right pictures', async () => {
    const { service } = setup(student(), { findUserById: vi.fn().mockResolvedValue(null) });
    await expect(login(service)).rejects.toMatchObject({ statusCode: 401 });
  });
});
