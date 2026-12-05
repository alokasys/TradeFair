import type { NextFunction, Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

const queryMock = vi.fn();
vi.mock('../lib/db.js', () => ({
  pgPool: { query: (...args: unknown[]) => queryMock(...args) },
}));
// config/env.ts calls process.exit(1) at import time if required vars
// (DATABASE_URL, JWT_SECRET, etc.) aren't set — which they aren't in a
// unit test process. Mocked rather than setting fake env vars, since
// nothing here exercises real JWT verification or DB config.
vi.mock('../config/env.js', () => ({
  env: { JWT_SECRET: 'test-secret-at-least-32-chars-long!!' },
}));

const { requireSelfOrTeacher, requireRole, authenticate, verifiedUserId } = await import('./auth.js');

function makeReq(user: Partial<Parameters<typeof requireSelfOrTeacher>[0]['user']> | undefined, studentId: string): Request {
  return { user, params: { studentId } } as unknown as Request;
}

describe('requireSelfOrTeacher', () => {
  beforeEach(() => {
    queryMock.mockReset();
  });

  it('allows a student accessing their own studentId', async () => {
    const next = vi.fn() as NextFunction;
    const req = makeReq({ sub: 'u1', role: 'student', studentId: 's1' } as never, 's1');
    await requireSelfOrTeacher(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith(); // called with no args = success
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('rejects a student accessing a DIFFERENT studentId, without querying the DB', async () => {
    const next = vi.fn() as NextFunction;
    const req = makeReq({ sub: 'u1', role: 'student', studentId: 's1' } as never, 's2');
    await requireSelfOrTeacher(req, {} as Response, next);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err).toBeDefined();
    expect(err.statusCode).toBe(403);
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('allows a teacher when the student is enrolled in one of their classrooms', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ id: 's2' }] });
    const next = vi.fn() as NextFunction;
    const req = makeReq({ sub: 'teacher-u1', role: 'teacher' } as never, 's2');
    await requireSelfOrTeacher(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith();
    expect(queryMock).toHaveBeenCalledTimes(1);
    expect(queryMock.mock.calls[0]?.[1]).toEqual(['teacher-u1', 's2']);
  });

  it('REGRESSION: rejects a teacher for a student NOT in any of their classrooms (role alone is not enough)', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] }); // no enrollment row found
    const next = vi.fn() as NextFunction;
    const req = makeReq({ sub: 'teacher-u1', role: 'teacher' } as never, 'some-other-students-id');
    await requireSelfOrTeacher(req, {} as Response, next);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err).toBeDefined();
    expect(err.statusCode).toBe(403);
  });

  it('allows an admin unconditionally, without querying the DB', async () => {
    const next = vi.fn() as NextFunction;
    const req = makeReq({ sub: 'admin-u1', role: 'admin' } as never, 'any-student-id');
    await requireSelfOrTeacher(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith();
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('allows a parent when the student is their own child', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ id: 's3' }] });
    const next = vi.fn() as NextFunction;
    const req = makeReq({ sub: 'parent-u1', role: 'parent' } as never, 's3');
    await requireSelfOrTeacher(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects a parent for a student who is not their child', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const next = vi.fn() as NextFunction;
    const req = makeReq({ sub: 'parent-u1', role: 'parent' } as never, 'not-my-kid');
    await requireSelfOrTeacher(req, {} as Response, next);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err.statusCode).toBe(403);
  });

  it('rejects when there is no authenticated user at all', async () => {
    const next = vi.fn() as NextFunction;
    const req = makeReq(undefined, 's1');
    await requireSelfOrTeacher(req, {} as Response, next);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err.statusCode).toBe(401);
  });
});

describe('requireRole', () => {
  it('calls next with no error when the user has an allowed role', () => {
    const next = vi.fn() as NextFunction;
    const req = { user: { sub: 'u1', role: 'teacher' } } as unknown as Request;
    requireRole('teacher', 'admin')(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects with 403 when the user has a disallowed role', () => {
    const next = vi.fn() as NextFunction;
    const req = { user: { sub: 'u1', role: 'student' } } as unknown as Request;
    requireRole('teacher', 'admin')(req, {} as Response, next);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err.statusCode).toBe(403);
  });

  it('rejects with 401 when there is no authenticated user', () => {
    const next = vi.fn() as NextFunction;
    const req = { user: undefined } as unknown as Request;
    requireRole('teacher')(req, {} as Response, next);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err.statusCode).toBe(401);
  });
});

const SECRET = 'test-secret-at-least-32-chars-long!!';
const signToken = (user: { sub: string; role: string; studentId?: string }) =>
  jwt.sign(user, SECRET, { expiresIn: '15m' });

describe('verifiedUserId', () => {
  it('returns sub from a valid Bearer token in header', () => {
    const token = signToken({ sub: 'u1', role: 'student' });
    const req = { headers: { authorization: `Bearer ${token}` } } as unknown as Request;
    expect(verifiedUserId(req)).toBe('u1');
  });

  it('returns sub from a valid cookie token', () => {
    const token = signToken({ sub: 'u2', role: 'teacher' });
    const req = { headers: {}, cookies: { access_token: token } } as unknown as Request;
    expect(verifiedUserId(req)).toBe('u2');
  });

  it('returns null when no token is present', () => {
    const req = { headers: {}, cookies: {} } as unknown as Request;
    expect(verifiedUserId(req)).toBeNull();
  });

  it('returns null for an invalid token', () => {
    const req = { headers: { authorization: 'Bearer invalid.token.here' } } as unknown as Request;
    expect(verifiedUserId(req)).toBeNull();
  });

  it('returns null for an empty Bearer value', () => {
    const req = { headers: { authorization: 'Bearer ' } } as unknown as Request;
    expect(verifiedUserId(req)).toBeNull();
  });

  it('returns null for an expired token', () => {
    const token = jwt.sign({ sub: 'u3', role: 'student' }, SECRET, { expiresIn: -1000 });
    const req = { headers: { authorization: `Bearer ${token}` } } as unknown as Request;
    expect(verifiedUserId(req)).toBeNull();
  });

  it('prefers header Bearer over cookie when both present', () => {
    const headerToken = signToken({ sub: 'header-user', role: 'student' });
    const cookieToken = signToken({ sub: 'cookie-user', role: 'student' });
    const req = {
      headers: { authorization: `Bearer ${headerToken}` },
      cookies: { access_token: cookieToken },
    } as unknown as Request;
    expect(verifiedUserId(req)).toBe('header-user');
  });
});

describe('authenticate middleware', () => {
  it('attaches user to request when Bearer token is valid', () => {
    const token = signToken({ sub: 'u1', role: 'student' });
    const req = { headers: { authorization: `Bearer ${token}` }, user: undefined } as unknown as Request;
    const next = vi.fn() as NextFunction;
    authenticate(req, {} as Response, next);
    expect(req.user!.sub).toBe('u1');
    expect(next).toHaveBeenCalledWith();
  });

  it('attaches user to request when cookie token is valid', () => {
    const token = signToken({ sub: 'u2', role: 'teacher' });
    const req = { headers: {}, cookies: { access_token: token }, user: undefined } as unknown as Request;
    const next = vi.fn() as NextFunction;
    authenticate(req, {} as Response, next);
    expect(req.user!.sub).toBe('u2');
  });

  it('calls next with 401 when no token is present', () => {
    const req = { headers: {}, cookies: {} } as unknown as Request;
    const next = vi.fn();
    authenticate(req, {} as Response, next);
    const err = next.mock.calls[0]?.[0];
    expect(err.statusCode).toBe(401);
  });

  it('calls next with 401 for an invalid token', () => {
    const req = { headers: { authorization: 'Bearer invalid.token.here' } } as unknown as Request;
    const next = vi.fn();
    authenticate(req, {} as Response, next);
    const err = next.mock.calls[0]?.[0];
    expect(err.statusCode).toBe(401);
  });

  it('calls next with 401 for an expired token', () => {
    const token = jwt.sign({ sub: 'u1', role: 'student' }, SECRET, { expiresIn: -1000 });
    const req = { headers: { authorization: `Bearer ${token}` } } as unknown as Request;
    const next = vi.fn();
    authenticate(req, {} as Response, next);
    const err = next.mock.calls[0]?.[0];
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe('Token expired');
  });
});
