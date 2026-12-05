import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

import type { JwtPayload, UserRole } from '@cognimesh/shared-types';
import { env } from '../config/env.js';
import { Errors } from './error-handler.js';
import { pgPool } from '../lib/db.js';

// Augment Express Request type with authenticated user context
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) return authHeader.slice(7);
  return req.cookies?.access_token as string | undefined;
}

/** The user ID from a valid access token on this request, or null. Never trusts an unverified token. */
export function verifiedUserId(req: Request): string | null {
  const token = extractToken(req);
  if (!token) return null;
  try {
    return (jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as JwtPayload).sub;
  } catch {
    return null;
  }
}

/** Validates the Bearer token (from header or httpOnly cookie) and attaches decoded payload to req.user. */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);

  if (!token) {
    return next(Errors.unauthorized('Missing authentication token'));
  }

  try {
    // Pinned explicitly rather than relying on jsonwebtoken's type-of-key
    // inference — defense in depth against algorithm-confusion attacks,
    // regardless of library version/defaults.
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as JwtPayload;
    req.user = payload;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(Errors.unauthorized('Token expired'));
    }
    return next(Errors.unauthorized('Invalid token'));
  }
}

/** Requires that the authenticated user has one of the specified roles. */
export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(Errors.unauthorized());
    }
    if (!roles.includes(req.user.role)) {
      return next(Errors.forbidden(`Requires role: ${roles.join(' or ')}`));
    }
    next();
  };
}

/** Ensures that a student can only access their own resources. */
export async function requireSelfOrTeacher(req: Request, _res: Response, next: NextFunction): Promise<void> {
  if (!req.user) return next(Errors.unauthorized());

  const targetStudentId = req.params['studentId'];

  if (
    req.user.role === 'admin' ||
    req.user.studentId === targetStudentId
  ) {
    return next();
  }

  // Teachers may only access students enrolled in one of their own
  // classrooms — not every student in the system. Role alone used to be
  // enough here, which let any teacher account pull any other teacher's
  // students' progress/badges/XP by ID.
  if (req.user.role === 'teacher' && targetStudentId) {
    const result = await pgPool.query<{ id: string }>(
      `SELECT ce.student_id AS id FROM class_enrollments ce
       JOIN classrooms c ON c.id = ce.classroom_id
       JOIN teachers t ON t.id = c.teacher_id
       WHERE t.user_id = $1 AND ce.student_id = $2 AND ce.removed_at IS NULL`,
      [req.user.sub, targetStudentId]
    );
    if (result.rows.length > 0) return next();
  }

  // Parents can only access their own children's data
  if (req.user.role === 'parent' && targetStudentId) {
    const result = await pgPool.query<{ id: string }>(
      `SELECT s.id FROM students s
       JOIN parents p ON p.id = s.parent_id
       JOIN users u ON u.id = p.user_id
       WHERE u.id = $1 AND s.id = $2`,
      [req.user.sub, targetStudentId]
    );
    if (result.rows.length > 0) return next();
  }

  next(Errors.forbidden());
}
