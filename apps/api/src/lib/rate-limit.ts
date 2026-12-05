import type { Request } from 'express';
import { ipKeyGenerator, rateLimit, type Options } from 'express-rate-limit';
import { RedisStore, type RedisReply } from 'rate-limit-redis';

import { env } from '../config/env.js';
import { verifiedUserId } from '../middleware/auth.js';
import { redis } from './db.js';

/**
 * The verified user when the request carries a valid token, otherwise the
 * client IP. IPv6 is grouped by /56 so rotating addresses inside one
 * allocation doesn't escape the limit.
 */
export function clientKey(req: Request): string {
  const userId = verifiedUserId(req);
  return userId ? `user:${userId}` : `ip:${ipKeyGenerator(req.ip ?? '')}`;
}

/**
 * Must be called after Redis connects: the Redis store loads its scripts at
 * creation, and the client has no offline queue.
 */
export function createLimiter(name: string, options: Partial<Options>) {
  return rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    // Fail open: a Redis outage shouldn't take every endpoint down with it.
    passOnStoreError: true,
    // Shared across Cloud Run instances in production. In-memory elsewhere,
    // so integration-test runs don't inherit each other's counts.
    ...(env.NODE_ENV === 'production' && {
      store: new RedisStore({
        sendCommand: (command: string, ...args: string[]) => redis.call(command, ...args) as Promise<RedisReply>,
        prefix: `rl:${name}:`,
      }),
    }),
    ...options,
  });
}
