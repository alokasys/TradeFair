import crypto from 'node:crypto';
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { ipKeyGenerator } from 'express-rate-limit';

import type { ApiError, ApiResponse } from '@cognimesh/shared-types';
import { env } from '../../config/env.js';
import { createLimiter } from '../../lib/rate-limit.js';
import { authenticate } from '../../middleware/auth.js';
import type { AuthService } from './auth.service.js';
import { isPictureId } from './picture-password.js';

const REFRESH_COOKIE_NAME = 'refresh_token';
const ACCESS_COOKIE_NAME = 'access_token';
const LOGGED_IN_COOKIE_NAME = 'logged_in';

// The frontend (Firebase Hosting) and this API (Cloud Run) live on
// different registrable domains in production, so this is a genuinely
// cross-SITE deployment, not just cross-origin — SameSite=Lax cookies get
// stored after the cross-site login POST but are then never sent back on
// the next cross-site fetch() (checking /auth/me, loading any page),
// making every login look like it silently failed. SameSite=None requires
// Secure, which is already true in production and would make the cookie
// invalid (rejected outright) if forced on in local dev, where
// frontend/API share the same site (same host, different port) and Lax
// already works — hence gating both on NODE_ENV together, not just one.
const CROSS_SITE_COOKIES = env.NODE_ENV === 'production';
const COOKIE_SAME_SITE: 'none' | 'lax' = CROSS_SITE_COOKIES ? 'none' : 'lax';

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: CROSS_SITE_COOKIES,
  sameSite: COOKIE_SAME_SITE,
  path: '/api/v1/auth',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
};

const ACCESS_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: CROSS_SITE_COOKIES,
  sameSite: COOKIE_SAME_SITE,
  path: '/api/v1',
  maxAge: 15 * 60 * 1000, // 15 minutes
};

// Non-httpOnly so frontend JS can check login state.
const LOGGED_IN_COOKIE_OPTIONS = {
  httpOnly: false,
  secure: CROSS_SITE_COOKIES,
  sameSite: COOKIE_SAME_SITE,
  path: '/',
  maxAge: 15 * 60 * 1000,
};

// Cleared with the options each was set with: in production a browser
// ignores a cross-site Set-Cookie that isn't SameSite=None, so a bare
// clearCookie left a still-valid access cookie behind after sign-out.
const AUTH_COOKIES = [
  [REFRESH_COOKIE_NAME, REFRESH_COOKIE_OPTIONS],
  [ACCESS_COOKIE_NAME, ACCESS_COOKIE_OPTIONS],
  [LOGGED_IN_COOKIE_NAME, LOGGED_IN_COOKIE_OPTIONS],
] as const;

function clearAuthCookies(res: Response) {
  for (const [name, options] of AUTH_COOKIES) res.clearCookie(name, options);
}

/**
 * Helper: set both access + refresh cookies and return a safe response.
 *
 * Also returns accessToken in the body (refreshToken still never does —
 * it stays cookie-only, unused client-side today, and more sensitive).
 * The cookies alone aren't enough on their own in production: the
 * frontend (Firebase Hosting) and this API (Cloud Run) are on different
 * registrable domains, and Safari's Intelligent Tracking Prevention
 * blocks cross-site cookies outright regardless of SameSite/Secure — no
 * cookie attribute fixes that. Returning the access token lets the
 * frontend attach it as `Authorization: Bearer <token>` instead, which
 * `authenticate` (middleware/auth.ts) already checks first, falling back
 * to the cookie only when there's no Bearer header — so this works
 * identically in every browser, cookies or not.
 */
function setAuthCookies(
  res: Response,
  tokens: { accessToken: string; expiresIn: number; refreshToken: string },
) {
  const { refreshToken, ...safe } = tokens;
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, REFRESH_COOKIE_OPTIONS);
  res.cookie(ACCESS_COOKIE_NAME, safe.accessToken, ACCESS_COOKIE_OPTIONS);
  res.cookie(LOGGED_IN_COOKIE_NAME, '1', LOGGED_IN_COOKIE_OPTIONS);
  return safe;
}

const RegisterTeacherSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  displayName: z.string().min(2).max(100),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const ClassCodeSchema = z.object({ code: z.string().trim().min(4).max(20) });

const ClassLoginSchema = z.object({
  code: z.string().trim().min(4).max(20),
  studentId: z.string().uuid(),
  pictures: z.array(z.string().refine(isPictureId, 'Unknown picture')).length(2),
});

const GoogleLoginSchema = z.object({
  code: z.string().min(1, 'Google authorization code is required'),
  redirectUri: z.string().min(1, 'Redirect URI is required'),
  role: z.enum(['teacher', 'student']).default('teacher'),
  codeVerifier: z.string().optional(),
  idTokenNonce: z.string().optional(),
});

const RegisterParentSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(2).max(100),
});

const RegisterChildSchema = z.object({
  parentName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  childName: z.string().trim().min(1).max(50),
  gradeLevel: z.enum(['PK', 'K', '1', '2', '3', '4', '5', '6', '7', '8']),
  consent: z.literal(true),
});

export function createAuthRouter(authService: AuthService): Router {
  const router = Router();

  const loginLimiter = createLimiter('login', {
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 10,
    message: { code: 'RATE_LIMITED', message: 'Too many login attempts. Try again in 15 minutes.' },
    // Per account per IP, not per IP alone: a whole classroom signs in from
    // one school NAT address, while brute force targets one account.
    keyGenerator: (req) =>
      `${ipKeyGenerator(req.ip ?? '')}:${String((req.body as { email?: unknown } | undefined)?.email ?? '').trim().toLowerCase()}`,
    // Skipped only in the local-dev default (NODE_ENV unset/'development'),
    // never 'test' or 'production' — the e2e suite now logs in as a fresh
    // provisioned student per test (classroom provisioning is the only path
    // to a new student account), which would otherwise exhaust this quickly
    // against a local server run the ordinary way. A 'production' or 'test'
    // deploy always keeps real login throttling.
    skip: () => env.NODE_ENV === 'development',
  });

  const ssoLimiter = createLimiter('sso', {
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 5,
    message: { code: 'RATE_LIMITED', message: 'Too many SSO attempts. Try again in 15 minutes.' },
  });


  // Teacher/parent self-registration had no rate limiting at all — unlike
  // every other auth endpoint in this file (login, SSO, demo) — despite each
  // successful call running bcrypt at 12 rounds and writing a real DB row,
  // making it a real resource-exhaustion/spam vector. Same skip rule as
  // loginLimiter, for the same reason (local e2e provisions real accounts).
  const registerLimiter = createLimiter('register', {
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 5,
    message: { code: 'RATE_LIMITED', message: 'Too many registration attempts. Try again in 15 minutes.' },
    skip: () => env.NODE_ENV === 'development',
  });

  /**
   * POST /auth/register/teacher
   * Teacher self-registration
   */
  router.post(
    '/register/teacher',
    registerLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = RegisterTeacherSchema.parse(req.body);
        const { tokens } = await authService.registerTeacher(input);
        const tokenResponse = setAuthCookies(res, tokens);

        const body: ApiResponse<typeof tokenResponse> = {
          data: tokenResponse,
          requestId: res.locals['requestId'] as string,
        };
        res.status(201).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /auth/register/student
   * Blocked: direct, unmediated student self-registration has no age gate
   * and no consent step, which doesn't satisfy COPPA for under-13 users.
   * Student accounts are now created only via teacher/school provisioning
   * (ClassroomService.provisionStudent, POST /classrooms/:id/students) —
   * the "school official" consent basis, not parental consent. The route
   * is kept (rather than removed outright) so old links/bookmarks get a
   * clear explanation instead of a bare 404.
   */
  router.post(
    '/register/student',
    (_req: Request, res: Response) => {
      const body: ApiError = {
        code: 'SCHOOL_ENROLLMENT_REQUIRED',
        message: "Student accounts are set up by your teacher or school, not created directly. Ask your teacher for your class login.",
        requestId: res.locals['requestId'] as string,
      };
      res.status(403).json(body);
    }
  );

  /**
   * POST /auth/register/child
   * A parent or guardian signs their child up and gives COPPA consent. Unlike
   * the blocked /register/student, an adult consents before anything is
   * collected, and the consent is logged with the account.
   */
  router.post(
    '/register/child',
    registerLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { parentName, email, password, childName, gradeLevel } = RegisterChildSchema.parse(req.body);
        const { tokens } = await authService.registerChild({ parentName, email, password, childName, gradeLevel }, {
          ipAddress: req.ip ?? '0.0.0.0',
          ...(req.headers['user-agent'] && { userAgent: req.headers['user-agent'] }),
        });
        const tokenResponse = setAuthCookies(res, tokens);

        const body: ApiResponse<typeof tokenResponse> = {
          data: tokenResponse,
          requestId: res.locals['requestId'] as string,
        };
        res.status(201).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  // Off unless ENABLE_DEMO is on: then the route doesn't exist at all.
  if (env.ENABLE_DEMO) {
    const demoLimiter = createLimiter('demo', {
      windowMs: 15 * 60 * 1000, // 15 minutes
      limit: 5,
      message: { code: 'RATE_LIMITED', message: 'Too many demo sessions started. Try again in 15 minutes.' },
    });

    /**
     * POST /auth/demo
     * Instant guest student session, no signup form — for prospective parents/
     * teachers to try a real practice session before creating an account.
     * Grade 2 Math is the only track seeded/free today, so that's what a demo
     * account gets; it's a real (if throwaway) student row, not a mock.
     */
    router.post(
      '/demo',
      demoLimiter,
      async (_req: Request, res: Response, next: NextFunction) => {
        try {
          const suffix = crypto.randomBytes(4).toString('hex');
          const { tokens } = await authService.registerStudent({
            email: `demo-${suffix}@cognimesh.local`,
            password: crypto.randomBytes(24).toString('hex'),
            displayName: `Explorer${suffix.slice(0, 4)}`,
            gradeLevel: '2',
          });
          const tokenResponse = setAuthCookies(res, tokens);

          const body: ApiResponse<typeof tokenResponse> = {
            data: tokenResponse,
            requestId: res.locals['requestId'] as string,
          };
          res.status(201).json(body);
        } catch (err) {
          next(err);
        }
      }
    );
  }

  /**
   * POST /auth/register/parent
   * Parent self-registration with COPPA consent
   */
  router.post(
    '/register/parent',
    registerLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = RegisterParentSchema.parse(req.body);
        const { tokens } = await authService.registerParent(input, {
          ipAddress: req.ip ?? '0.0.0.0',
          ...(req.headers['user-agent'] && { userAgent: req.headers['user-agent'] }),
        });
        const tokenResponse = setAuthCookies(res, tokens);

        const body: ApiResponse<typeof tokenResponse> = {
          data: tokenResponse,
          requestId: res.locals['requestId'] as string,
        };
        res.status(201).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /auth/google
   * Google SSO — exchange authorization code for tokens
   */
  router.post(
    '/google',
    ssoLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = GoogleLoginSchema.parse(req.body);

        // Validate redirect URI comes from a trusted frontend origin
        const allowedOrigins = env.ALLOWED_REDIRECT_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
        let redirectOrigin: string;
        try {
          redirectOrigin = new URL(input.redirectUri).origin;
        } catch {
          res.status(400).json({ code: 'BAD_REQUEST', message: 'Invalid redirect URI format' });
          return;
        }
        if (!allowedOrigins.includes(redirectOrigin)) {
          res.status(400).json({ code: 'BAD_REQUEST', message: 'Redirect URI origin is not allowed' });
          return;
        }

        const { tokens, isNewUser, displayName } = await authService.googleLoginWithCode(
          input.code, input.redirectUri, input.role, {
            ...(req.headers['user-agent'] && { userAgent: req.headers['user-agent'] }),
            ...(req.ip && { ipAddress: req.ip }),
          },
          input.codeVerifier,
          input.idTokenNonce
        );

        const tokenResponse = setAuthCookies(res, tokens);

        const body: ApiResponse<typeof tokenResponse & { isNewUser: boolean; displayName: string }> = {
          data: { ...tokenResponse, isNewUser, displayName },
          requestId: res.locals['requestId'] as string,
        };
        res.status(isNewUser ? 201 : 200).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /auth/login
   * Email + password login for all user types
   */
  router.post(
    '/login',
    loginLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = LoginSchema.parse(req.body);
        const { tokens } = await authService.login(input, {
          ...(req.headers['user-agent'] && { userAgent: req.headers['user-agent'] }),
          ...(req.ip && { ipAddress: req.ip }),
        });

        const tokenResponse = setAuthCookies(res, tokens);

        const body: ApiResponse<typeof tokenResponse> = {
          data: tokenResponse,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  // A whole class signs in from one school IP, so these are per IP and
  // generous; the per-student lockout in classLogin is what stops guessing.
  const classLoginLimitOptions = {
    windowMs: 15 * 60 * 1000,
    keyGenerator: (req: Request) => `ip:${ipKeyGenerator(req.ip ?? '')}`,
    skip: () => env.NODE_ENV === 'development',
  };
  const classRosterLimiter = createLimiter('class-roster', {
    ...classLoginLimitOptions,
    limit: 100,
    message: { code: 'RATE_LIMITED', message: 'Too many class code tries. Try again in 15 minutes.' },
  });
  const classLoginLimiter = createLimiter('class-login', {
    ...classLoginLimitOptions,
    limit: 300,
    message: { code: 'RATE_LIMITED', message: 'Too many sign-in tries. Try again in 15 minutes.' },
  });

  /**
   * POST /auth/class-login/roster
   * Names a student can pick after typing their class login code.
   */
  router.post(
    '/class-login/roster',
    classRosterLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { code } = ClassCodeSchema.parse(req.body);
        const roster = await authService.classLoginRoster(code);
        const body: ApiResponse<typeof roster> = { data: roster, requestId: res.locals['requestId'] as string };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /auth/class-login
   * Class login code + picked student + their two pictures in order.
   */
  router.post(
    '/class-login',
    classLoginLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = ClassLoginSchema.parse(req.body);
        const { tokens } = await authService.classLogin(input, {
          ...(req.headers['user-agent'] && { userAgent: req.headers['user-agent'] }),
          ...(req.ip && { ipAddress: req.ip }),
        });
        const tokenResponse = setAuthCookies(res, tokens);
        const body: ApiResponse<typeof tokenResponse> = { data: tokenResponse, requestId: res.locals['requestId'] as string };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /auth/refresh
   * Exchange a refresh token for new access + refresh tokens
   */
  router.post(
    '/refresh',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const refreshToken = req.cookies?.refresh_token ?? req.body?.refreshToken;
        if (!refreshToken || typeof refreshToken !== 'string') {
          res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Refresh token is required' });
          return;
        }

        const tokens = await authService.refreshTokens(refreshToken, {
          ...(req.headers['user-agent'] && { userAgent: req.headers['user-agent'] }),
          ...(req.ip && { ipAddress: req.ip }),
        });

        const tokenResponse = setAuthCookies(res, tokens);

        const body: ApiResponse<typeof tokenResponse> = {
          data: tokenResponse,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /auth/logout
   * Clear the auth cookies and revoke the refresh token. No access token
   * needed: after 15 idle minutes it has expired, and signing out must still
   * revoke the 30-day refresh token. Revoking needs that token itself.
   */
  router.post(
    '/logout',
    async (req: Request, res: Response, next: NextFunction) => {
      // Before the revoke, so a failed revoke still signs the browser out.
      clearAuthCookies(res);
      try {
        // Express 5 leaves req.body undefined when a request has none, as
        // the web app's logout does.
        const refreshToken = req.cookies?.refresh_token ?? req.body?.refreshToken;
        if (refreshToken && typeof refreshToken === 'string') {
          await authService.logout(refreshToken);
        }
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * PATCH /auth/me
   * Update the authenticated user's display name
   */
  router.patch(
    '/me',
    authenticate,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { displayName } = z.object({ displayName: z.string().min(1).max(100) }).parse(req.body);
        await authService.updateDisplayName(req.user!.sub, displayName);
        res.json({
          data: { ...req.user, displayName },
          requestId: res.locals['requestId'] as string,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /auth/me
   * Returns the authenticated user's identity, with their current display name
   * (the token doesn't carry it, so a rename is read back from here).
   */
  router.get(
    '/me',
    authenticate,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const displayName = await authService.getDisplayName(req.user!.sub);
        const body: ApiResponse<NonNullable<typeof req.user> & { displayName: string | null }> = {
          data: { ...req.user!, displayName },
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
