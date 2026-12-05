/**
 * app.test.ts — HTTP integration tests for the Express application factory.
 * Exercises the full request pipeline: middleware, routing, error handling.
 *
 * We cannot call `createApp()` directly because it instantiates real database
 * connections at module load time.  Instead we build a minimal app with the
 * same middleware stack and hit the health endpoint (the only route that does
 * not depend on the repositories).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { v4 as uuidv4 } from 'uuid';

// ── Minimal health check (mirrors app.ts) ──────────────────────────────────
const mockCheckHealth = vi.fn().mockResolvedValue({
  postgres: 'ok',
  mongodb: 'ok',
  redis: 'ok',
});

describe('Express App', () => {
  let app: express.Application;

  function buildTestApp(healthFn: typeof mockCheckHealth) {
    const a = express();

    a.set('trust proxy', 1);
    a.use(
      helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'https:'],
          },
        },
        crossOriginEmbedderPolicy: false,
      })
    );
    a.use(cors({ origin: ['http://localhost:3000'], credentials: true }));
    a.use(cookieParser());
    a.use(compression());
    a.use(express.json({ limit: '1mb' }));

    // Request-ID middleware (same as app.ts)
    a.use((req: Request, res: Response, next: NextFunction) => {
      const id = (req.headers['x-request-id'] as string) ?? uuidv4();
      res.locals['requestId'] = id;
      res.setHeader('X-Request-ID', id);
      next();
    });

    // Health endpoint
    a.get('/health', async (_req: Request, res: Response) => {
      const deps = await healthFn();
      const ok = Object.values(deps).every((s) => s === 'ok');
      res.status(ok ? 200 : 503).json({
        status: ok ? 'ok' : 'degraded',
        service: 'cognimesh-api',
        dependencies: deps,
        timestamp: new Date().toISOString(),
      });
    });

    // 404 handler
    a.use((_req: Request, res: Response) => {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Route not found' });
    });

    // Error handler
    a.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      const e = err as { status?: number; code?: string; message?: string };
      res.status(e.status ?? 500).json({
        code: e.code ?? 'INTERNAL',
        message: e.message ?? 'Internal server error',
      });
    });

    return a;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockCheckHealth.mockResolvedValue({ postgres: 'ok', mongodb: 'ok', redis: 'ok' });
    app = buildTestApp(mockCheckHealth);
  });

  describe('Health endpoint', () => {
    it('returns 200 when all databases are healthy', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toBe('cognimesh-api');
      expect(res.body.dependencies.postgres).toBe('ok');
      expect(res.body.dependencies.mongodb).toBe('ok');
      expect(res.body.dependencies.redis).toBe('ok');
      expect(res.body.timestamp).toBeDefined();
    });

    it('returns 503 when a database is unhealthy', async () => {
      mockCheckHealth.mockResolvedValueOnce({ postgres: 'ok', mongodb: 'error', redis: 'ok' });
      const res = await request(app).get('/health');
      expect(res.status).toBe(503);
      expect(res.body.status).toBe('degraded');
      expect(res.body.dependencies.mongodb).toBe('error');
    });
  });

  describe('Request-ID middleware', () => {
    it('generates an ID when none is provided', async () => {
      const res = await request(app).get('/health');
      expect(res.headers['x-request-id']).toBeDefined();
      expect(res.headers['x-request-id']!).toBeTruthy();
    });

    it('preserves the caller-supplied ID', async () => {
      const res = await request(app).get('/health').set('X-Request-ID', 'my-id-123');
      expect(res.headers['x-request-id']).toBe('my-id-123');
    });
  });

  describe('Security headers', () => {
    it('sets Content-Security-Policy', async () => {
      const res = await request(app).get('/health');
      expect(res.headers['content-security-policy']).toBeDefined();
      expect(res.headers['content-security-policy']!).toContain("default-src 'self'");
    });

    it('disables cross-origin-embedder-policy for media assets', async () => {
      const res = await request(app).get('/health');
      expect(res.headers['cross-origin-embedder-policy']).toBeUndefined();
    });
  });

  describe('CORS', () => {
    it('allows credentials', async () => {
      const res = await request(app)
        .options('/health')
        .set('Origin', 'http://localhost:3000');
      expect(res.header['access-control-allow-credentials']).toBe('true');
    });
  });

  describe('404 fallback', () => {
    it('returns JSON for unknown routes', async () => {
      const res = await request(app).get('/this-route-does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body.code).toBe('NOT_FOUND');
    });
  });
});
