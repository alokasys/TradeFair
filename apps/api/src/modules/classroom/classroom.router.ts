import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';

import type { ApiResponse } from '@cognimesh/shared-types';
import { authenticate, requireRole } from '../../middleware/auth.js';
import type { ClassroomService } from './classroom.service.js';

const CreateClassroomSchema = z.object({
  name: z.string().min(1).max(200),
  gradeLevel: z.enum(['PK', 'K', '1', '2', '3', '4', '5', '6', '7', '8']),
  schoolId: z.string().uuid().optional(),
});

const JoinClassroomSchema = z.object({
  joinCode: z.string().min(1).max(10),
});

const ProvisionStudentSchema = z.object({
  displayName: z.string().min(1).max(50),
});

const CreateAssignmentSchema = z.object({
  name: z.string().min(1).max(200),
  skillIds: z.array(z.string()).min(1),
  dueDate: z.string().datetime().optional(),
});

export function createClassroomRouter(classroomService: ClassroomService): Router {
  const router = Router();

  /**
   * POST /classrooms
   * Create a new classroom (teacher only)
   */
  router.post(
    '/',
    authenticate,
    requireRole('teacher'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = CreateClassroomSchema.parse(req.body);
        const classroom = await classroomService.createClassroom(req.user!.sub, input);

        const body: ApiResponse<typeof classroom> = {
          data: classroom,
          requestId: res.locals['requestId'] as string,
        };
        res.status(201).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /classrooms
   * List the authenticated teacher's classrooms
   */
  router.get(
    '/',
    authenticate,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const classrooms = await classroomService.getTeacherClassrooms(req.user!.sub);

        const body: ApiResponse<typeof classrooms> = {
          data: classrooms,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /classrooms/:id
   * Get a single classroom by ID
   */
  router.get(
    '/:id',
    authenticate,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = req.params['id'] as string;
        const classroom = await classroomService.getClassroomById(id, req.user!);

        const body: ApiResponse<typeof classroom> = {
          data: classroom,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /classrooms/:id/students
   * Get the roster of students enrolled in a classroom
   */
  router.get(
    '/:id/students',
    authenticate,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const classroomId = req.params['id'] as string;
        const students = await classroomService.getClassroomRoster(classroomId, req.user!.sub);

        const body: ApiResponse<typeof students> = {
          data: students,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /classrooms/:id/progress
   * Per-student learning progress and "needs attention" flags (owning teacher or admin)
   */
  router.get(
    '/:id/progress',
    authenticate,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const classroomId = req.params['id'] as string;
        const progress = await classroomService.getClassroomProgress(classroomId, req.user!);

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

  /**
   * POST /classrooms/:id/students
   * Teacher provisions a new student account, enrolled in this classroom.
   * The only way a new student account gets created now (see
   * POST /auth/register/student, which is blocked). Returns login
   * credentials once — the teacher is responsible for relaying them to
   * the student.
   */
  router.post(
    '/:id/students',
    authenticate,
    requireRole('teacher'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const classroomId = req.params['id'] as string;
        const input = ProvisionStudentSchema.parse(req.body);
        const result = await classroomService.provisionStudent(req.user!.sub, classroomId, input);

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
   * POST /classrooms/join
   * Student joins a classroom using a join code
   */
  router.post(
    '/join',
    authenticate,
    requireRole('student'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { joinCode } = JoinClassroomSchema.parse(req.body);
        const classroom = await classroomService.joinClassroom(req.user!.sub, joinCode);

        const body: ApiResponse<typeof classroom> = {
          data: classroom,
          requestId: res.locals['requestId'] as string,
        };
        res.status(201).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * DELETE /classrooms/:id/students/:studentId
   * Remove a student from a classroom (teacher only)
   */
  router.delete(
    '/:id/students/:studentId',
    authenticate,
    requireRole('teacher'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const classroomId = req.params['id'] as string;
        const studentId = req.params['studentId'] as string;

        await classroomService.removeStudent(classroomId, studentId, req.user!.sub);

        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /classrooms/:id/assignments
   * Create a new assignment for a classroom (teacher only)
   */
  router.post(
    '/:id/assignments',
    authenticate,
    requireRole('teacher'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const classroomId = req.params['id'] as string;
        const input = CreateAssignmentSchema.parse(req.body);
        const assignment = await classroomService.createAssignment(
          req.user!.sub,
          classroomId,
          input
        );

        const body: ApiResponse<typeof assignment> = {
          data: assignment,
          requestId: res.locals['requestId'] as string,
        };
        res.status(201).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /classrooms/:id/assignments
   * List assignments for a classroom
   */
  router.get(
    '/:id/assignments',
    authenticate,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const classroomId = req.params['id'] as string;
        const assignments = await classroomService.getClassroomAssignments(classroomId, req.user!);

        const body: ApiResponse<typeof assignments> = {
          data: assignments,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * PUT /classrooms/:id/login-code
   * Turn on picture login for the class, or replace its code (owning teacher only).
   */
  router.put(
    '/:id/login-code',
    authenticate,
    requireRole('teacher'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await classroomService.rotateLoginCode(req.params['id'] as string, req.user!.sub);
        const body: ApiResponse<typeof result> = { data: result, requestId: res.locals['requestId'] as string };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * DELETE /classrooms/:id/login-code
   * Turn off picture login for the class (owning teacher only).
   */
  router.delete(
    '/:id/login-code',
    authenticate,
    requireRole('teacher'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        await classroomService.disableLoginCode(req.params['id'] as string, req.user!.sub);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /classrooms/:id/students/:studentId/picture-password
   * New random picture password for a student, returned once to print (owning teacher only).
   */
  router.post(
    '/:id/students/:studentId/picture-password',
    authenticate,
    requireRole('teacher'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const studentId = z.string().uuid().parse(req.params['studentId']);
        const result = await classroomService.resetPicturePassword(req.params['id'] as string, studentId, req.user!.sub);
        const body: ApiResponse<typeof result> = { data: result, requestId: res.locals['requestId'] as string };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * POST /classrooms/:id/students/:studentId/password
   * New temporary password for a student whose login a teacher created, returned once (owning teacher only).
   */
  router.post(
    '/:id/students/:studentId/password',
    authenticate,
    requireRole('teacher'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const classroomId = z.string().uuid().parse(req.params['id']);
        const studentId = z.string().uuid().parse(req.params['studentId']);
        const result = await classroomService.resetStudentPassword(classroomId, studentId, req.user!.sub);
        const body: ApiResponse<typeof result> = { data: result, requestId: res.locals['requestId'] as string };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
