import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import type { AuthService } from './auth.service.js';

const env = vi.hoisted(() => ({
  NODE_ENV: 'production',
  JWT_SECRET: 'test-secret-at-least-32-characters-long',
  JWT_EXPIRY: '15m',
  ENABLE_TEACHER_LOGIN: true,
  ENABLE_DEMO: false,
}));
vi.mock('../../config/env.js', () => ({ env }));
vi.mock('../../lib/rate-limit.js', () => ({ createLimiter: () => (_req: Request, _res: Response, next: NextFunction) => next() }));
vi.mock('../../lib/db.js', () => ({ pgPool: {} }));
vi.mock('../../lib/logger.js', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

const sign = (expiresIn: number) => jwt.sign({ sub: 'user-1', email: 'a@b.co', role: 'teacher' }, env.JWT_SECRET, { expiresIn });
const accessToken = sign(900);

// The router reads NODE_ENV when it loads, so each mode gets a fresh copy.
async function app(nodeEnv: string, logout = vi.fn().mockResolvedValue(undefined)) {
  env.NODE_ENV = nodeEnv;
  vi.resetModules();
  const { createAuthRouter } = await import('./auth.router.js');
  const { errorHandler } = await import('../../middleware/error-handler.js');
  const authService = {
    login: vi.fn().mockResolvedValue({ tokens: { accessToken, expiresIn: 900, refreshToken: 'refresh-1' } }),
    registerChild: vi.fn().mockResolvedValue({ tokens: { accessToken, expiresIn: 900, refreshToken: 'refresh-1' } }),
    registerStudent: vi.fn().mockResolvedValue({ tokens: { accessToken, expiresIn: 900, refreshToken: 'refresh-1' } }),
    logout,
  };
  const server = express();
  server.use(express.json());
  server.use(cookieParser());
  server.use('/api/v1/auth', createAuthRouter(authService as unknown as AuthService));
  server.use(errorHandler);
  return { server, authService };
}

type Cookie = { value: string; attributes: Record<string, string> };

function cookiesOf(res: request.Response): Map<string, Cookie> {
  const header = res.headers['set-cookie'] as unknown as string[] | undefined;
  return new Map(
    (header ?? []).map((line) => {
      const [pair, ...attrs] = line.split('; ');
      const [name, value] = pair!.split('=') as [string, string];
      const attributes = Object.fromEntries(attrs.map((a) => {
        const [k, v = 'true'] = a.split('=');
        return [k!.toLowerCase(), v];
      }));
      return [name, { value, attributes }];
    })
  );
}

const AUTH_COOKIES = ['access_token', 'logged_in', 'refresh_token'];

function expectAllCleared(res: request.Response) {
  const cleared = cookiesOf(res);
  expect([...cleared.keys()].sort()).toEqual(AUTH_COOKIES);
  for (const [name, { value, attributes }] of cleared) {
    expect(value, name).toBe('');
    expect(new Date(attributes['expires']!).getTime(), name).toBeLessThan(Date.now());
  }
}

describe.each(['production', 'development'])('POST /auth/logout (%s cookies)', (nodeEnv) => {
  // A browser drops a Set-Cookie whose attributes don't let it replace the
  // cookie: a cross-site response can't set a SameSite=Lax one. Sign-out
  // then left the access cookie in place in Chrome, still valid, and
  // /login sent the user straight back to /dashboard.
  it('clears each auth cookie with the attributes it was set with', async () => {
    const { server } = await app(nodeEnv);
    const set = cookiesOf(await request(server).post('/api/v1/auth/login').send({ email: 'a@b.co', password: 'pw' }));
    expect([...set.keys()].sort()).toEqual(AUTH_COOKIES);

    const logout = await request(server).post('/api/v1/auth/logout').set('Authorization', `Bearer ${accessToken}`);
    expect(logout.status).toBe(204);
    expectAllCleared(logout);
    const cleared = cookiesOf(logout);
    for (const [name, { attributes }] of set) {
      for (const key of ['path', 'samesite', 'secure', 'httponly']) {
        expect(cleared.get(name)!.attributes[key], `${name} ${key}`).toBe(attributes[key]);
      }
    }
    // Cross-site in production; plain http on localhost in development,
    // where a Secure or SameSite=None cookie would be rejected.
    expect(set.get('access_token')!.attributes).toMatchObject(
      nodeEnv === 'production' ? { samesite: 'None', secure: 'true' } : { samesite: 'Lax' }
    );
    if (nodeEnv !== 'production') expect(set.get('access_token')!.attributes['secure']).toBeUndefined();
  });
});

describe('POST /auth/logout', () => {
  it('revokes the refresh token the cookie carries', async () => {
    const { server, authService } = await app('production');
    const res = await request(server)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Cookie', 'refresh_token=refresh-1');
    expect(res.status).toBe(204);
    expect(authService.logout).toHaveBeenCalledWith('refresh-1');
    expectAllCleared(res);
  });

  // Safari never sends the cross-site refresh cookie, and the web app's
  // logout has no body: req.body.refreshToken threw, a 500 on every logout.
  it('signs out a request with neither a refresh cookie nor a body', async () => {
    const { server, authService } = await app('production');
    const res = await request(server).post('/api/v1/auth/logout').set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(204);
    expect(authService.logout).not.toHaveBeenCalled();
    expectAllCleared(res);
  });

  // After 15 idle minutes the access token has expired; a 401 here used to
  // leave the 30-day refresh token unrevoked and its cookie in place.
  it('still revokes and clears when the access token has expired', async () => {
    const { server, authService } = await app('production');
    const res = await request(server)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${sign(-10)}`)
      .set('Cookie', 'refresh_token=refresh-1');
    expect(res.status).toBe(204);
    expect(authService.logout).toHaveBeenCalledWith('refresh-1');
    expectAllCleared(res);
  });

  it('still clears the cookies when revoking fails', async () => {
    const { server } = await app('production', vi.fn().mockRejectedValue(new Error('database unavailable')));
    const res = await request(server).post('/api/v1/auth/logout').set('Cookie', 'refresh_token=refresh-1');
    expect(res.status).toBe(500);
    expectAllCleared(res);
  });
});

describe('POST /auth/refresh', () => {
  it('asks for a refresh token instead of crashing when there is no cookie or body', async () => {
    const { server } = await app('production');
    const res = await request(server).post('/api/v1/auth/refresh');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('POST /auth/register/child', () => {
  const valid = {
    parentName: 'Pat Lee',
    email: '  Pat@Example.com ',
    password: 'longenough',
    childName: ' Mia ',
    gradeLevel: '3',
    consent: true,
  };

  it('signs the new student in, with the email and names cleaned up', async () => {
    const { server, authService } = await app('production');
    const res = await request(server).post('/api/v1/auth/register/child').set('User-Agent', 'test-agent').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({ accessToken, expiresIn: 900 });
    expect([...cookiesOf(res).keys()].sort()).toEqual(AUTH_COOKIES);
    expect(authService.registerChild).toHaveBeenCalledWith(
      { parentName: 'Pat Lee', email: 'pat@example.com', password: 'longenough', childName: 'Mia', gradeLevel: '3' },
      expect.objectContaining({ userAgent: 'test-agent' })
    );
  });

  it.each([
    ['without consent', { consent: undefined }],
    ['when consent is false', { consent: false }],
    ['when consent is the string "true"', { consent: 'true' }],
    ['for a grade outside K-8', { gradeLevel: '9' }],
    ['for a blank child name', { childName: '   ' }],
    ['for a short password', { password: 'short' }],
    ['for a bad email', { email: 'not-an-email' }],
  ])('refuses %s', async (_label, change) => {
    const { server, authService } = await app('production');
    const res = await request(server).post('/api/v1/auth/register/child').send({ ...valid, ...change });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(authService.registerChild).not.toHaveBeenCalled();
  });
});

describe('POST /auth/demo', () => {
  it("doesn't exist while the demo is off, which is the default", async () => {
    env.ENABLE_DEMO = false;
    const { server, authService } = await app('production');

    const res = await request(server).post('/api/v1/auth/demo');

    expect(res.status).toBe(404);
    expect(authService.registerStudent).not.toHaveBeenCalled();
  });

  it('starts a throwaway student session when turned on', async () => {
    env.ENABLE_DEMO = true;
    try {
      const { server, authService } = await app('production');

      const res = await request(server).post('/api/v1/auth/demo');

      expect(res.status).toBe(201);
      expect(authService.registerStudent).toHaveBeenCalledWith(expect.objectContaining({ email: expect.stringMatching(/^demo-[0-9a-f]{8}@cognimesh\.local$/) }));
    } finally {
      env.ENABLE_DEMO = false;
    }
  });
});
