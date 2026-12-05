/**
 * Express application factory.
 * Separated from server.ts so it can be imported in tests without starting a server.
 */
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { v4 as uuidv4 } from 'uuid';
import type { Request, Response, NextFunction } from 'express';

import { env } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';

// ─── Repositories ────────────────────────────────────────────
import { AuthRepository } from './modules/auth/auth.repository.js';
import { CurriculumRepository } from './modules/curriculum/curriculum.repository.js';
import { SessionRepository } from './modules/session/session.repository.js';
import { QuestionRepository } from './modules/session/question.repository.js';
import { ClassroomRepository } from './modules/classroom/classroom.repository.js';
import { RepairRepository } from './modules/repair/repair.repository.js';

// ─── Services ────────────────────────────────────────────────
import { AuthService } from './modules/auth/auth.service.js';
import { CurriculumService } from './modules/curriculum/curriculum.service.js';
import { AdaptiveEngineClient } from './modules/session/adaptive.client.js';
import { GamificationService } from './modules/gamification/gamification.service.js';
import { SessionService } from './modules/session/session.service.js';
import { ClassroomService } from './modules/classroom/classroom.service.js';
import { ParentService } from './modules/parent/parent.service.js';
import { SupportService } from './modules/support/support.service.js';
import { BookProgressService } from './modules/books/books.service.js';
import { RepairService } from './modules/repair/repair.service.js';

// ─── Routers ─────────────────────────────────────────────────
import { createAuthRouter } from './modules/auth/auth.router.js';
import { createCurriculumRouter } from './modules/curriculum/curriculum.router.js';
import { createSessionRouter } from './modules/session/session.router.js';
import { createGamificationRouter } from './modules/gamification/gamification.router.js';
import { createClassroomRouter } from './modules/classroom/classroom.router.js';
import { createParentRouter } from './modules/parent/parent.router.js';
import { createSupportRouter } from './modules/support/support.router.js';
import { createBooksRouter } from './modules/books/books.router.js';
import { createRepairRouter } from './modules/repair/repair.router.js';

import { pgPool, getMongoDB, checkDatabaseHealth } from './lib/db.js';
import { clientKey, createLimiter } from './lib/rate-limit.js';

export function createApp(): express.Application {
  const app = express();

  // Cloud Run's socket peer is always 169.254.169.126, and the real client
  // IP is appended as the last X-Forwarded-For entry (measured 2026-10-15).
  // Without this, every client shared one rate-limit bucket; trusting more
  // than one hop would let clients spoof their IP.
  app.set('trust proxy', 1);

  // ─── Security headers ───────────────────────────────────────
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
      crossOriginEmbedderPolicy: false, // Required for media assets
    })
  );

  // ─── CORS ───────────────────────────────────────────────────
  const corsOrigins =
    env.NODE_ENV === 'production'
      ? env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
      : ['http://localhost:3000', 'http://localhost:3001'];
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    })
  );

  // Before the limiter: its key reads the access-token cookie.
  app.use(cookieParser());

  // ─── Global rate limiting ────────────────────────────────────
  // Per verified user for authenticated requests, per IP otherwise.
  // Set high enough for schools (500 students behind one NAT IP).
  app.use(
    createLimiter('global', {
      windowMs: 60 * 1000,
      limit: 600, // 600 requests per minute per key
      message: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' },
      // Same dev-only exemption as auth.router.ts's loginLimiter: local e2e
      // runs now do several requests per test (teacher/classroom/student
      // provisioning, then login) where a single self-registration call
      // used to suffice, which was enough to trip this against a suite
      // this size. Never skipped in 'test' or 'production'.
      skip: (req) => req.path === '/health' || env.NODE_ENV === 'development',
      keyGenerator: clientKey,
    })
  );

  // ─── Body parsing + compression ────────────────────────────
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));

  // ─── Request ID injection ──────────────────────────────────
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = (req.headers['x-request-id'] as string) ?? uuidv4();
    res.locals['requestId'] = requestId;
    res.setHeader('X-Request-ID', requestId);
    next();
  });

  // ─── Health check (no auth required) ──────────────────────
  // Previously returned 200 unconditionally — a total outage of Postgres,
  // MongoDB, *and* Redis would still have reported "ok" to Cloud Run's
  // health checks and any uptime monitoring, since checkDatabaseHealth()
  // existed but was never actually wired up anywhere.
  app.get('/health', async (_req: Request, res: Response) => {
    const dependencies = await checkDatabaseHealth();
    const allHealthy = Object.values(dependencies).every((status) => status === 'ok');
    res.status(allHealthy ? 200 : 503).json({
      status: allHealthy ? 'ok' : 'degraded',
      service: 'cognimesh-api',
      dependencies,
      timestamp: new Date().toISOString(),
    });
  });

  // ─── Dependency wiring ─────────────────────────────────────
  const mongo = getMongoDB();

  const authRepo = new AuthRepository(pgPool);
  const curriculumRepo = new CurriculumRepository(pgPool);
  const sessionRepo = new SessionRepository(pgPool, mongo);
  // Choice ids are keyed off JWT_SECRET so no new secret is needed. Rotating
  // it only affects questions on screen at that moment: they grade as wrong.
  const questionRepo = new QuestionRepository(mongo, env.JWT_SECRET);
  const classroomRepo = new ClassroomRepository(pgPool);

  const authService = new AuthService(authRepo);
  const curriculumService = new CurriculumService(curriculumRepo, mongo);
  const adaptiveClient = new AdaptiveEngineClient();
  const gamificationService = new GamificationService(pgPool);
  const sessionService = new SessionService(
    sessionRepo,
    questionRepo,
    curriculumRepo,
    adaptiveClient,
    gamificationService
  );
  const classroomService = new ClassroomService(classroomRepo, authService);
  const parentService = new ParentService(authRepo, curriculumRepo, gamificationService);
  const supportService = new SupportService(authRepo);
  const repairRepo = new RepairRepository(pgPool);
  const repairService = new RepairService(repairRepo);

  // ─── Routes ────────────────────────────────────────────────
  app.use('/api/v1/auth', createAuthRouter(authService));
  app.use('/api/v1/curriculum', createCurriculumRouter(curriculumService));
  app.use('/api/v1/sessions', createSessionRouter(sessionService));
  app.use('/api/v1/gamification', createGamificationRouter(gamificationService));
  app.use('/api/v1/classrooms', createClassroomRouter(classroomService));
  app.use('/api/v1/parents', createParentRouter(parentService));
  app.use('/api/v1/support', createSupportRouter(supportService));
  app.use('/api/v1/books', createBooksRouter(new BookProgressService(pgPool)));
  app.use('/api/v1/repair', createRepairRouter(repairService));

  // ─── 404 handler ───────────────────────────────────────────
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'Route not found' });
  });

  // ─── Error handler (must be last) ──────────────────────────
  app.use(errorHandler);

  return app;
}
