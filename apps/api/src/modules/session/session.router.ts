import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';

import type { ApiResponse } from '@cognimesh/shared-types';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { Errors } from '../../middleware/error-handler.js';
import type { SessionService } from './session.service.js';

const StartSessionSchema = z.object({
  skillId: z.string().min(1),
  sessionType: z.enum(['practice', 'assignment', 'diagnostic']).default('practice'),
  assignmentId: z.string().uuid().optional(),
});

const SubmitAnswerSchema = z.object({
  questionId: z.string().min(1),
  answer: z.union([z.string(), z.array(z.string())]),
  timeToAnswerMs: z.number().int().min(0).max(600_000), // Max 10 minutes per question
  hintUsed: z.boolean().default(false),
});

export function createSessionRouter(sessionService: SessionService): Router {
  const router = Router();

  /**
   * POST /sessions
   * Start a new practice session for a skill.
   * Only students can start sessions.
   */
  router.post(
    '/',
    authenticate,
    requireRole('student'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!req.user?.studentId) {
          throw Errors.forbidden('Student profile not found for this user');
        }

        const { skillId, sessionType, assignmentId } = StartSessionSchema.parse(req.body);
        const result = await sessionService.startSession(req.user.studentId, {
          skillId,
          sessionType,
          ...(assignmentId && { assignmentId }),
        });

        const body: ApiResponse<typeof result> = {
          data: result,
          requestId: res.locals['requestId'] as string,
        };
        res.status(201).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /sessions/:sessionId/answers
   * Submit an answer to the current question in a session.
   */
  router.post(
    '/:sessionId/answers',
    authenticate,
    requireRole('student'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!req.user?.studentId) {
          throw Errors.forbidden('Student profile not found for this user');
        }

        const sessionId = String(req.params['sessionId']);
        const input = SubmitAnswerSchema.parse(req.body);

        const result = await sessionService.submitAnswer(sessionId, req.user.studentId, input);

        const body: ApiResponse<typeof result> = {
          data: result,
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
