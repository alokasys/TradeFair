import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';

import type { ApiResponse } from '@cognimesh/shared-types';
import { clientKey, createLimiter } from '../../lib/rate-limit.js';
import { authenticate } from '../../middleware/auth.js';
import type { SupportService } from './support.service.js';

const MessageSchema = z.object({
  kind: z.enum(['feedback', 'help']),
  message: z.string().trim().min(10, 'Please write at least 10 characters.').max(2000, 'Please keep it under 2,000 characters.'),
});

export function createSupportRouter(supportService: SupportService): Router {
  const router = Router();

  const messageLimiter = createLimiter('support', {
    windowMs: 60 * 60 * 1000,
    limit: 5,
    keyGenerator: clientKey,
    message: { code: 'RATE_LIMITED', message: 'Too many messages. Try again in an hour.' },
  });

  /** GET /support/contact — whether messages can be sent, and the address replies would go to */
  router.get('/contact', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const contact = await supportService.contact(req.user!.sub);
      const body: ApiResponse<typeof contact> = { data: contact, requestId: res.locals['requestId'] as string };
      res.json(body);
    } catch (err) {
      next(err);
    }
  });

  /** POST /support/messages — email feedback or a help request to the support inbox */
  router.post('/messages', authenticate, messageLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { kind, message } = MessageSchema.parse(req.body);
      const user = req.user!;
      const result = await supportService.send(
        { userId: user.sub, role: user.role, ...(user.gradeLevel ? { gradeLevel: user.gradeLevel } : {}) },
        kind,
        message,
        req.headers['user-agent'],
      );
      const body: ApiResponse<typeof result> = { data: result, requestId: res.locals['requestId'] as string };
      res.status(201).json(body);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
