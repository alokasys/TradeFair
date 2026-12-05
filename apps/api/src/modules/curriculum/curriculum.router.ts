import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';

import type { ApiResponse } from '@cognimesh/shared-types';
import { authenticate, requireSelfOrTeacher } from '../../middleware/auth.js';
import { Errors } from '../../middleware/error-handler.js';
import type { CurriculumService } from './curriculum.service.js';

const SubjectSchema = z.enum(['math', 'ela', 'science', 'social_studies']);
const GradeLevelSchema = z.enum(['PK', 'K', '1', '2', '3', '4', '5', '6', '7', '8']);

// The free tier is Math at the student's own grade (owner's decision,
// 2026-11-14; it was Math Grade 2 for everyone, so a free Pre-K child saw
// Grade 2). Only students are gated; teachers, parents and admins reviewing
// content never are. A token from before grades were in it counts as Grade 2.
function assertSubjectAccess(req: Request, subject: string, gradeLevel: string): void {
  if (req.user?.role !== 'student' || req.user.isPremium) return;
  if (subject === 'math' && gradeLevel === (req.user.gradeLevel ?? '2')) return;
  throw Errors.forbidden('Upgrade to premium to access this subject or grade level');
}

export function createCurriculumRouter(curriculumService: CurriculumService): Router {
  const router = Router();

  /**
   * GET /curriculum/tree/:studentId
   * Returns the full skill tree for a student (subject + grade from query params).
   */
  router.get(
    '/tree/:studentId',
    authenticate,
    requireSelfOrTeacher,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const studentId = String(req.params['studentId']);
        const { subject, gradeLevel } = z
          .object({ subject: SubjectSchema, gradeLevel: GradeLevelSchema })
          .parse(req.query);
        assertSubjectAccess(req, subject, gradeLevel);

        const tree = await curriculumService.getSkillTree(studentId, subject, gradeLevel);

        const body: ApiResponse<typeof tree> = {
          data: tree,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /curriculum/recommendations/:studentId
   * Returns recommended next skills for a student.
   */
  router.get(
    '/recommendations/:studentId',
    authenticate,
    requireSelfOrTeacher,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const studentId = String(req.params['studentId']);
        const { subject, gradeLevel, limit } = z
          .object({
            subject: SubjectSchema,
            gradeLevel: GradeLevelSchema,
            limit: z.coerce.number().int().min(1).max(10).default(5),
          })
          .parse(req.query);
        assertSubjectAccess(req, subject, gradeLevel);

        const recommendations = await curriculumService.getRecommendedSkills(
          studentId,
          subject,
          gradeLevel,
          limit
        );

        const body: ApiResponse<typeof recommendations> = {
          data: recommendations,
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
