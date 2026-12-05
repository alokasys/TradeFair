/**
 * Database connections — PostgreSQL, MongoDB, Redis.
 * Each connection is a singleton. Call connect() at startup,
 * disconnect() on graceful shutdown.
 */
import { MongoClient, type Db } from 'mongodb';
import { Pool } from 'pg';
import { Redis } from 'ioredis';

import { env } from '../config/env.js';
import { logger } from './logger.js';
import { retryUntilDeadline } from './retry.js';
import { ensureMongoIndexes } from './mongo-indexes.js';

// ─────────────────────────────────────────────
// PostgreSQL
// ─────────────────────────────────────────────

export const pgPool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pgPool.on('error', (err) => {
  logger.error({ err }, 'Unexpected PostgreSQL pool error');
});

// ─────────────────────────────────────────────
// MongoDB
// ─────────────────────────────────────────────

let mongoClient: MongoClient | null = null;
let mongoDB: Db | null = null;

export async function connectMongo(): Promise<Db> {
  if (mongoDB) return mongoDB;

  const client = new MongoClient(env.MONGODB_URI, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 5_000,
    socketTimeoutMS: 45_000,
  });

  try {
    await client.connect();
  } catch (err) {
    await client.close().catch(() => {});
    throw err;
  }
  mongoClient = client;
  mongoDB = client.db();
  logger.info('MongoDB connected');
  // Not awaited: startup must not wait on (or fail because of) an index build.
  // Logged as an error so it reaches Error Reporting; db:seed creates the
  // same indexes and fails loudly.
  ensureMongoIndexes(mongoDB).catch((err: unknown) => logger.error({ err }, 'Could not ensure MongoDB indexes'));
  return mongoDB;
}

export function getMongoDB(): Db {
  if (!mongoDB) throw new Error('MongoDB not connected. Call connectMongo() first.');
  return mongoDB;
}

// ─────────────────────────────────────────────
// Redis
// ─────────────────────────────────────────────

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  enableOfflineQueue: false,
  lazyConnect: true,
});

// Until Redis is first ready, connectAll is still waiting for it and a
// failure is an expected startup retry, logged like the other stores'.
let redisWasReady = false;
redis.on('ready', () => { redisWasReady = true; });
redis.on('error', (err: unknown) => {
  if (redisWasReady) logger.error({ err }, 'Redis connection error');
  else logger.warn({ err }, 'Redis not reachable yet; retrying');
});

// ─────────────────────────────────────────────
// Health check
// ─────────────────────────────────────────────

export async function checkDatabaseHealth(): Promise<{
  postgres: 'ok' | 'error';
  mongodb: 'ok' | 'error';
  redis: 'ok' | 'error';
}> {
  const results = {
    postgres: 'error' as 'ok' | 'error',
    mongodb: 'error' as 'ok' | 'error',
    redis: 'error' as 'ok' | 'error',
  };

  try {
    await pgPool.query('SELECT 1');
    results.postgres = 'ok';
  } catch {}

  try {
    await getMongoDB().command({ ping: 1 });
    results.mongodb = 'ok';
  } catch {}

  try {
    await redis.ping();
    results.redis = 'ok';
  } catch {}

  return results;
}

// ─────────────────────────────────────────────
// Connect all
// ─────────────────────────────────────────────

// A new Cloud Run instance can fail to reach the database VM for its first
// few seconds; one failed first connect to any store used to exit the process
// and fail the whole deploy (2026-10-25, twice). Cloud Run's startup probe
// allows far longer than this.
const STARTUP_DB_DEADLINE_MS = 60_000;

const warnRetry = (store: string) => (err: unknown, attempt: number, delayMs: number) =>
  logger.warn({ err, attempt, retryInMs: delayMs }, `${store} not reachable yet; retrying`);

// ioredis reconnects on its own after a failed connect() (calling connect()
// again would open a second connection), so wait for it to become ready.
async function connectRedis(): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  let lastError: unknown;
  const recordError = (err: unknown) => { lastError = err; };
  redis.on('error', recordError);
  try {
    await Promise.race([
      new Promise<void>((resolve) => {
        redis.once('ready', () => resolve());
        redis.connect().catch(() => {});
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const cause = lastError instanceof Error ? lastError.message : `status ${redis.status}`;
          reject(new Error(`Redis not ready after ${STARTUP_DB_DEADLINE_MS}ms: ${cause}`, { cause: lastError }));
        }, STARTUP_DB_DEADLINE_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    redis.off('error', recordError);
  }
}

export async function connectAll(): Promise<void> {
  await Promise.all([
    retryUntilDeadline(() => pgPool.connect(), { deadlineMs: STARTUP_DB_DEADLINE_MS, onRetry: warnRetry('PostgreSQL') })
      .then((client) => { client.release(); logger.info('PostgreSQL connected'); }),
    retryUntilDeadline(connectMongo, { deadlineMs: STARTUP_DB_DEADLINE_MS, onRetry: warnRetry('MongoDB') }),
    connectRedis().then(() => logger.info('Redis connected')),
  ]);
}

export async function disconnectAll(): Promise<void> {
  await Promise.all([
    pgPool.end(),
    mongoClient?.close(),
    redis.quit(),
  ]);
  logger.info('All database connections closed');
}
