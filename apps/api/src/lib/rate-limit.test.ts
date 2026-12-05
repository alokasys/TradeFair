import type { Request } from 'express';
import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const SECRET = 'rate-limit-test-secret-at-least-32-characters';

vi.mock('../config/env.js', () => ({
  env: { JWT_SECRET: 'rate-limit-test-secret-at-least-32-characters', NODE_ENV: 'test' },
}));
vi.mock('./db.js', () => ({
  redis: { call: vi.fn() },
  pgPool: {},
}));

import { env } from '../config/env.js';
import { redis } from './db.js';
import { clientKey, createLimiter } from './rate-limit.js';

function req(overrides: { ip?: string; bearer?: string; cookie?: string }): Request {
  return {
    ip: overrides.ip ?? '203.0.113.7',
    headers: overrides.bearer ? { authorization: `Bearer ${overrides.bearer}` } : {},
    cookies: overrides.cookie ? { access_token: overrides.cookie } : {},
  } as unknown as Request;
}

const token = (sub: string, secret = SECRET, expiresIn: jwt.SignOptions['expiresIn'] = '15m') =>
  jwt.sign({ sub, role: 'student' }, secret, { algorithm: 'HS256', expiresIn });

describe('clientKey', () => {
  it('keys a valid Bearer token by user', () => {
    expect(clientKey(req({ bearer: token('u1') }))).toBe('user:u1');
  });

  it('keys a valid access-token cookie by user', () => {
    expect(clientKey(req({ cookie: token('u1') }))).toBe('user:u1');
  });

  it('falls back to IP for a token with a forged signature, so it cannot mint fresh buckets', () => {
    expect(clientKey(req({ cookie: token('victim', 'some-other-secret-that-is-32-chars-long') }))).toBe('ip:203.0.113.7');
  });

  it('falls back to IP for an unsigned or malformed token', () => {
    const unsigned = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from('{"sub":"u1"}').toString('base64url')}.`;
    expect(clientKey(req({ cookie: unsigned }))).toBe('ip:203.0.113.7');
    expect(clientKey(req({ bearer: 'not-a-jwt' }))).toBe('ip:203.0.113.7');
  });

  it('falls back to IP for an expired token', () => {
    expect(clientKey(req({ bearer: token('u1', SECRET, '-1s') }))).toBe('ip:203.0.113.7');
  });

  it('groups IPv6 clients by /56, so rotating addresses in one allocation shares a bucket', () => {
    const a = clientKey(req({ ip: '2601:5cc:4600:de50::1' }));
    const b = clientKey(req({ ip: '2601:5cc:4600:deff:1234::9' }));
    const otherAllocation = clientKey(req({ ip: '2601:5cc:4600:df00::1' }));
    expect(a).toBe(b);
    expect(a).not.toBe(otherAllocation);
  });
});

describe('createLimiter', () => {
  beforeEach(() => {
    vi.mocked(redis.call).mockReset();
  });

  it('keeps counts in memory outside production', () => {
    createLimiter('t1', { windowMs: 1000, limit: 1 });
    expect(redis.call).not.toHaveBeenCalled();
  });

  it('stores counts in Redis in production', async () => {
    vi.mocked(redis.call).mockResolvedValue('sha');
    (env as { NODE_ENV: string }).NODE_ENV = 'production';
    try {
      createLimiter('t2', { windowMs: 1000, limit: 1 });
    } finally {
      (env as { NODE_ENV: string }).NODE_ENV = 'test';
    }
    await vi.waitFor(() => expect(redis.call).toHaveBeenCalledWith('SCRIPT', 'LOAD', expect.any(String)));
  });
});
