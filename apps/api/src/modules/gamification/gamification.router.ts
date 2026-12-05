import { Router, type Request, type Response, type NextFunction } from 'express';

import type { ApiResponse } from '@cognimesh/shared-types';
import { authenticate, requireSelfOrTeacher } from '../../middleware/auth.js';
import type { GamificationService } from './gamification.service.js';

export function createGamificationRouter(gamificationService: GamificationService): Router {
  const router = Router();

  /**
   * GET /badges
   * List all available badges (no auth required)
   */
  router.get('/badges', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const badges = await gamificationService.getAllBadges();
      const body: ApiResponse<typeof badges> = { data: badges, requestId: res.locals['requestId'] as string };
      res.json(body);
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /students/:studentId/badges
   * Earned badges for a student (requires auth)
   */
  router.get(
    '/students/:studentId/badges',
    authenticate,
    requireSelfOrTeacher,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const studentId = req.params['studentId'] as string;
        const badges = await gamificationService.getEarnedBadges(studentId);
        const body: ApiResponse<typeof badges> = { data: badges, requestId: res.locals['requestId'] as string };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /students/:studentId/xp
   * XP history with pagination (requires auth)
   */
  router.get(
    '/students/:studentId/xp',
    authenticate,
    requireSelfOrTeacher,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const studentId = req.params['studentId'] as string;
        const limit = Math.min(parseInt(req.query['limit'] as string || '50', 10), 100);
        const offset = parseInt(req.query['offset'] as string || '0', 10);
        const data = await gamificationService.getXpHistory(studentId, limit, offset);
        const body: ApiResponse<typeof data> = { data, requestId: res.locals['requestId'] as string };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /students/:studentId/stats
   * Student stats summary (requires auth)
   */
  router.get(
    '/students/:studentId/stats',
    authenticate,
    requireSelfOrTeacher,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const studentId = req.params['studentId'] as string;
        const stats = await gamificationService.getStats(studentId);
        const body: ApiResponse<typeof stats> = { data: stats, requestId: res.locals['requestId'] as string };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /leaderboard
   * Top students by XP among the requester's classmates (requires auth)
   */
  router.get('/leaderboard', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const requested = Number.parseInt(req.query['limit'] as string, 10);
      const limit = Number.isNaN(requested) ? 20 : Math.min(Math.max(requested, 1), 50);
      const data = await gamificationService.getLeaderboard(req.user!.sub, limit);
      const body: ApiResponse<typeof data> = { data, requestId: res.locals['requestId'] as string };
      res.json(body);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
