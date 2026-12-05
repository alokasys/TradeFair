import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';

import type { ApiResponse } from '@cognimesh/shared-types';
import { authenticate, requireRole } from '../../middleware/auth.js';
import type { ParentService } from './parent.service.js';

const LinkChildSchema = z.object({
  studentId: z.string().uuid(),
});

export function createParentRouter(parentService: ParentService): Router {
  const router = Router();

  /**
   * GET /parents/children
   * List the authenticated parent's children
   */
  router.get(
    '/children',
    authenticate,
    requireRole('parent'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const children = await parentService.getChildren(req.user!.sub);
        const body: ApiResponse<typeof children> = {
          data: children,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /parents/children
   * Link an existing student to the authenticated parent
   */
  router.post(
    '/children',
    authenticate,
    requireRole('parent'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { studentId } = LinkChildSchema.parse(req.body);
        const ua = req.headers['user-agent'];
        await parentService.linkChild(req.user!.sub, studentId, {
          ipAddress: req.ip ?? '0.0.0.0',
          ...(ua ? { userAgent: ua } : {}),
        });
        const body: ApiResponse<{ linked: true }> = {
          data: { linked: true },
          requestId: res.locals['requestId'] as string,
        };
        res.status(201).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /parents/children/:studentId/progress
   * Get a child's skill mastery and gamification stats
   */
  router.get(
    '/children/:studentId/progress',
    authenticate,
    requireRole('parent'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const studentId = req.params['studentId'] as string;
        const progress = await parentService.getChildProgress(req.user!.sub, studentId);
        const body: ApiResponse<typeof progress> = {
          data: progress,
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
