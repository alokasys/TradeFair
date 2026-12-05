/**
 * Auth integration tests — runs against the real dev databases.
 * Prerequisites: docker compose up -d (postgres, mongodb, redis)
 * Run: npm run test:int
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Application } from 'express';
import jwt from 'jsonwebtoken';

import type { ApiResponse, AuthTokens, JwtPayload } from '@cognimesh/shared-types';
import { createApp } from '../app.js';
import { connectAll, disconnectAll, pgPool } from '../lib/db.js';
import { DEV_CREDS, cleanupDevUsers, seedDevUsers } from './helpers/db.js';

let app: Application;

beforeAll(async () => {
  await connectAll();
  await seedDevUsers(pgPool);
  app = createApp();
});

afterAll(async () => {
  await cleanupDevUsers(pgPool);
  await disconnectAll();
});

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

async function loginAs(role: 'teacher' | 'student'): Promise<string> {
  const creds = DEV_CREDS[role];
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: creds.email, password: creds.password });

  expect(res.status, `Login as ${role} failed: ${JSON.stringify(res.body)}`).toBe(200);
  return (res.body as ApiResponse<AuthTokens>).data.accessToken;
}

// ─────────────────────────────────────────────────────────────
// Teacher auth
// ─────────────────────────────────────────────────────────────

describe('Teacher auth', () => {
  it('logs in with dev teacher credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: DEV_CREDS.teacher.email, password: DEV_CREDS.teacher.password });

    expect(res.status).toBe(200);
    const body = res.body as ApiResponse<AuthTokens>;
    expect(body.data.accessToken).toBeTruthy();
    expect(body.data.expiresIn).toBe(900);
    expect(body.requestId).toBeTruthy();
  });

  it('GET /me returns teacher identity', async () => {
    const token = await loginAs('teacher');
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const payload = (res.body as ApiResponse<JwtPayload>).data;
    expect(payload.role).toBe('teacher');
    expect(payload.sub).toBeTruthy();
    expect(payload.studentId).toBeUndefined();
  });

  it('GET /me returns the display name as last saved, not as it was at sign-in', async () => {
    const token = await loginAs('teacher');
    const rename = (displayName: string) =>
      request(app).patch('/api/v1/auth/me').set('Authorization', `Bearer ${token}`).send({ displayName });
    const me = async () =>
      ((await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`)).body as ApiResponse<{ displayName: string }>)
        .data.displayName;

    expect(await me()).toBe(DEV_CREDS.teacher.displayName);
    expect((await rename('Ms. Rivera')).status).toBe(200);
    expect(await me()).toBe('Ms. Rivera');
    expect((await rename(DEV_CREDS.teacher.displayName)).status).toBe(200);
  });

  it('JWT payload has correct structure for teacher', async () => {
    const token = await loginAs('teacher');
    const decoded = jwt.decode(token) as JwtPayload;

    expect(decoded.role).toBe('teacher');
    expect(decoded.sub).toMatch(/^[0-9a-f-]{36}$/); // UUID
    expect(decoded.exp).toBeGreaterThan(Date.now() / 1000);
    expect(decoded.iat).toBeLessThanOrEqual(Date.now() / 1000);
  });
});

// ─────────────────────────────────────────────────────────────
// Student auth
// ─────────────────────────────────────────────────────────────

describe('Student auth', () => {
  it('logs in with dev student credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: DEV_CREDS.student.email, password: DEV_CREDS.student.password });

    expect(res.status).toBe(200);
    const body = res.body as ApiResponse<AuthTokens>;
    expect(body.data.accessToken).toBeTruthy();
    expect(body.data.expiresIn).toBe(900);
  });

  it('GET /me returns student identity with studentId', async () => {
    const token = await loginAs('student');
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const payload = (res.body as ApiResponse<JwtPayload>).data;
    expect(payload.role).toBe('student');
    expect(payload.sub).toBeTruthy();
    expect(payload.studentId).toBeTruthy(); // Must include studentId for session endpoints
  });

  it('JWT payload includes studentId for student role', async () => {
    const token = await loginAs('student');
    const decoded = jwt.decode(token) as JwtPayload;

    expect(decoded.role).toBe('student');
    expect(decoded.studentId).toMatch(/^[0-9a-f-]{36}$/); // UUID
    expect(decoded.sub).toMatch(/^[0-9a-f-]{36}$/);
  });
});

// ─────────────────────────────────────────────────────────────
// Teacher registration
// ─────────────────────────────────────────────────────────────

describe('Teacher registration', () => {
  const tempEmail = `register-test-${Date.now()}@cognimesh.local`;

  afterAll(async () => {
    await pgPool.query(`DELETE FROM users WHERE email = $1`, [tempEmail]);
  });

  it('registers a new teacher and returns tokens', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register/teacher')
      .send({ email: tempEmail, password: 'Register123', displayName: 'Test Teacher' });

    expect(res.status).toBe(201);
    const body = res.body as ApiResponse<AuthTokens>;
    expect(body.data.accessToken).toBeTruthy();
    expect(body.data.expiresIn).toBe(900);
  });

  it('rejects duplicate email with 409', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register/teacher')
      .send({ email: tempEmail, password: 'Register123', displayName: 'Duplicate' });

    expect(res.status).toBe(409);
  });

  it('rejects password shorter than 8 characters with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register/teacher')
      .send({ email: 'short-pw@cognimesh.local', password: 'abc123', displayName: 'Short' });

    expect(res.status).toBe(400);
  });

  it('rejects missing displayName with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register/teacher')
      .send({ email: 'nodisplay@cognimesh.local', password: 'ValidPass1' });

    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────────────────────
// Auth error cases
// ─────────────────────────────────────────────────────────────

describe('Auth error cases', () => {
  it('rejects wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: DEV_CREDS.teacher.email, password: 'WrongPassword1' });

    expect(res.status).toBe(401);
  });

  it('rejects unknown email with 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@cognimesh.local', password: 'SomePassword1' });

    expect(res.status).toBe(401);
  });

  it('rejects GET /me with no Authorization header with 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects GET /me with malformed token with 401', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not.a.real.jwt');

    expect(res.status).toBe(401);
  });

  it('rejects GET /me with "Bearer " but no token with 401', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer ');

    expect(res.status).toBe(401);
  });

  it('rejects login with invalid email format with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: 'ValidPass1' });

    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────────────────────
// Health check (sanity)
// ─────────────────────────────────────────────────────────────

describe('Health check', () => {
  it('returns 200 ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('cognimesh-api');
  });
});
