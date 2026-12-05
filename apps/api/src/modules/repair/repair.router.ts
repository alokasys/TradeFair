import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';

import type { ApiResponse } from '@cognimesh/shared-types';
import { authenticate, requireRole } from '../../middleware/auth.js';
import type { RepairService } from './repair.service.js';
const CategorySchema = z.enum(['auto', 'home', 'appliance']);
const MilestoneStatusSchema = z.enum([
  'pending', 'in_progress', 'completed', 'blocked',
]);
const LineItemCategorySchema = z.enum(['labor', 'parts', 'fee', 'tax']);

const CreateJobSchema = z.object({
  category: CategorySchema,
  title: z.string().min(1).max(200),
  description: z.string().nullable().optional(),
  addressCity: z.string().nullable().optional(),
  addressState: z.string().nullable().optional(),
  addressZip: z.string().nullable().optional(),
});

const UpdateJobSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().nullable().optional(),
});

const LineItemSchema = z.object({
  technicalDescription: z.string().min(1),
  plainLanguageDescription: z.string().nullable().optional(),
  category: LineItemCategorySchema,
  quantity: z.coerce.number().int().positive(),
  unitPrice: z.coerce.number().nonnegative(),
  lineTotal: z.coerce.number().nonnegative(),
  benchmarkLow: z.coerce.number().nonnegative().nullable().optional(),
  benchmarkMid: z.coerce.number().nonnegative().nullable().optional(),
  benchmarkHigh: z.coerce.number().nonnegative().nullable().optional(),
  overchargeFlag: z.boolean().optional(),
});

const CreateQuoteSchema = z.object({
  jobId: z.string().uuid(),
  providerId: z.string().uuid(),
  totalAmount: z.coerce.number().nonnegative(),
  currency: z.string().min(1).max(3).default('USD'),
  lineItems: z.array(LineItemSchema).min(1),
});

const ApproveQuoteSchema = z.object({
  approve: z.boolean(),
});

const CreateMilestoneSchema = z.object({
  jobId: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().nullable().optional(),
  status: MilestoneStatusSchema.default('pending'),
  orderIndex: z.coerce.number().int().nonnegative(),
  dueAt: z.string().datetime().nullable().optional(),
});

const UpdateMilestoneSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().nullable().optional(),
  status: MilestoneStatusSchema.optional(),
});

const BenchmarkQuerySchema = z.object({
  category: CategorySchema.optional(),
  serviceType: z.string().optional(),
  region: z.string().optional(),
});

const PhotoSchema = z.object({
  jobId: z.string().uuid(),
  milestoneId: z.string().uuid().nullable().optional(),
  url: z.string().url(),
  caption: z.string().nullable().optional(),
  takenAt: z.string().datetime().nullable().optional(),
});

// ─── Router ─────────────────────────────────────────────────

export function createRepairRouter(repairService: RepairService): Router {
  const router = Router();

  /** GET /repair/jobs — List jobs for the authenticated user. */
  router.get(
    '/jobs',
    authenticate,
    requireRole('customer', 'provider', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = BenchmarkQuerySchema.safeParse(req.query);
        const filters: Record<string, string | undefined> = parsed.success
          ? (parsed.data as Record<string, string | undefined>)
          : {};

        const { jobs, total } = await repairService.listJobs(
          {
            category: filters.category as any,
            status: filters.status as any,
            providerId: filters.providerId as string | undefined,
            page: filters.page ? Number(filters.page) : undefined,
            pageSize: filters.pageSize ? Number(filters.pageSize) : undefined,
          },
          req.user!.sub,
          req.user!.role
        );

        const body: ApiResponse<{ jobs: typeof jobs; total: number }> = {
          data: { jobs, total },
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /** POST /repair/jobs — Create a new repair job (customer only). */
  router.post(
    '/jobs',
    authenticate,
    requireRole('customer'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = CreateJobSchema.parse({ ...req.body, description: req.body.description ?? undefined });
        const job = await repairService.createJob(input, req.user!.sub);

        const body: ApiResponse<typeof job> = {
          data: job,
          requestId: res.locals['requestId'] as string,
        };
        res.status(201).json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /** GET /repair/jobs/:id — Get a job with quotes, milestones, photos. */
  router.get(
    '/jobs/:id',
    authenticate,
    requireRole('customer', 'provider', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const job = await repairService.getJob(
          String(req.params['id']),
          req.user!.sub,
          req.user!.role
        );

        const body: ApiResponse<typeof job> = {
          data: job,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /** PATCH /repair/jobs/:id — Update job details. */
  router.patch(
    '/jobs/:id',
    authenticate,
    requireRole('customer', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = UpdateJobSchema.parse({ ...req.body, title: req.body.title ?? undefined });
        const job = await repairService.updateJob(
          String(req.params['id']),
          input,
          req.user!.sub,
          req.user!.role
        );

        const body: ApiResponse<typeof job> = {
          data: job,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /** POST /repair/jobs/:id/quotes — Attach an itemized quote to a job. */
  router.post(
    '/jobs/:jobId/quotes',
    authenticate,
    requireRole('provider'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = CreateQuoteSchema.parse({
          ...req.body,
          jobId: req.params['jobId'],
          providerId: req.user!.sub,
        });
        const result = await repairService.createQuote(input);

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

  /** PATCH /repair/jobs/:id/quotes/:quoteId — Approve or reject a quote. */
  router.patch(
    '/jobs/:jobId/quotes/:quoteId',
    authenticate,
    requireRole('customer'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = ApproveQuoteSchema.parse(req.body);
        await repairService.approveQuote(
          String(req.params['quoteId']),
          req.user!.sub,
          input.approve
        );
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  /** POST /repair/jobs/:id/milestones — Create a milestone (provider/admin). */
  router.post(
    '/jobs/:jobId/milestones',
    authenticate,
    requireRole('provider', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = CreateMilestoneSchema.parse({
          ...req.body,
          jobId: req.params['jobId'],
        });
        const result = await repairService.createMilestone(input as never);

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

  /** PATCH /repair/milestones/:id — Update a milestone (provider/admin). */
  router.patch(
    '/milestones/:id',
    authenticate,
    requireRole('provider', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = UpdateMilestoneSchema.parse(req.body);
        await repairService.updateMilestone(
          String(req.params['id']),
          input,
          input.status === 'completed' ? new Date() : null
        );
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  /** GET /repair/benchmarks — Fair pricing benchmarks. */
  router.get(
    '/benchmarks',
    authenticate,
    requireRole('customer', 'provider', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const query = BenchmarkQuerySchema.parse({ ...req.query, category: req.query.category ?? undefined });
        const benchmarks = await repairService.findBenchmarks(query);

        const body: ApiResponse<typeof benchmarks> = {
          data: benchmarks,
          requestId: res.locals['requestId'] as string,
        };
        res.json(body);
      } catch (err) {
        next(err);
      }
    }
  );

  /** POST /repair/jobs/:id/photos — Attach a photo to a job. */
  router.post(
    '/jobs/:jobId/photos',
    authenticate,
    requireRole('customer', 'provider', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = PhotoSchema.parse({
          ...req.body,
          jobId: req.params['jobId'],
        });
        res.status(201).json({
          data: { received: true },
          requestId: res.locals['requestId'] as string,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}