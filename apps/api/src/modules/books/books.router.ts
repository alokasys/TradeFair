import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';

import type { ApiResponse } from '@cognimesh/shared-types';
import { clientKey, createLimiter } from '../../lib/rate-limit.js';
import { authenticate } from '../../middleware/auth.js';
import { Errors } from '../../middleware/error-handler.js';
import { BOOK_CHAPTERS } from './book-catalog.js';
import type { BookProgressService } from './books.service.js';

const ProgressSchema = z.object({
  chapter: z.number().int().min(0),
  block: z.number().int().min(0).max(100_000),
  percent: z.number().int().min(0).max(100),
  finished: z.boolean().default(false),
});

// The Library is premium only (owner's decision, 2026-12-04). The books are
// public domain and served as static files, so the gate is here and in the UI.
// Only students keep a place; staff may read without one.
function requirePremiumStudent(req: Request): string {
  const user = req.user!;
  if (user.role !== 'student' || !user.studentId) throw Errors.forbidden('Only students keep a place in a book');
  if (!user.isPremium) throw Errors.forbidden('The Library is part of CogniMesh Premium');
  return user.studentId;
}

export function createBooksRouter(progress: BookProgressService): Router {
  const router = Router();

  // A save follows page turns, at most every few seconds, plus one on leaving.
  const saveLimiter = createLimiter('books', {
    windowMs: 60 * 1000,
    limit: 60,
    keyGenerator: clientKey,
    message: { code: 'RATE_LIMITED', message: 'Too many saves. Try again in a minute.' },
  });

  /** GET /books/progress — the student's place in each book they've opened */
  router.get('/progress', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rows = await progress.list(requirePremiumStudent(req));
      const body: ApiResponse<typeof rows> = { data: rows, requestId: res.locals['requestId'] as string };
      res.json(body);
    } catch (err) {
      next(err);
    }
  });

  /** PUT /books/:bookId/progress — save the student's place */
  router.put('/:bookId/progress', authenticate, saveLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const studentId = requirePremiumStudent(req);
      const bookId = String(req.params['bookId']);
      const chapters = Object.hasOwn(BOOK_CHAPTERS, bookId) ? BOOK_CHAPTERS[bookId] : undefined;
      if (chapters === undefined) throw Errors.notFound('Book', bookId);
      const input = ProgressSchema.parse(req.body);
      if (input.chapter >= chapters) throw Errors.badRequest(`This book has ${chapters} chapters`);
      const row = await progress.save(studentId, bookId, input);
      const body: ApiResponse<typeof row> = { data: row, requestId: res.locals['requestId'] as string };
      res.json(body);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
