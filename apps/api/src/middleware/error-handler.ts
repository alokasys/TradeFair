import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { v4 as uuidv4 } from 'uuid';

import type { ApiError } from '@cognimesh/shared-types';
import { logger } from '../lib/logger.js';

/** Structured application errors — throw these from service/controller layers. */
export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly message: string,
    public readonly statusCode: number,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/** Common error factory helpers */
export const Errors = {
  notFound: (resource: string, id: string) =>
    new AppError(`${resource.toUpperCase()}_NOT_FOUND`, `${resource} not found: ${id}`, 404),

  unauthorized: (reason = 'Authentication required') =>
    new AppError('UNAUTHORIZED', reason, 401),

  forbidden: (reason = 'Insufficient permissions') =>
    new AppError('FORBIDDEN', reason, 403),

  badRequest: (message: string, details?: Record<string, unknown>) =>
    new AppError('BAD_REQUEST', message, 400, details),

  conflict: (message: string) =>
    new AppError('CONFLICT', message, 409),

  internal: (message = 'An unexpected error occurred') =>
    new AppError('INTERNAL_ERROR', message, 500),
};

/** Express error handling middleware — must be last in the chain. */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = (req.headers['x-request-id'] as string) ?? uuidv4();

  if (err instanceof AppError) {
    const body: ApiError = {
      code: err.code,
      message: err.message,
      requestId,
      ...(err.details !== undefined && { details: err.details }),
    };
    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof ZodError) {
    const body: ApiError = {
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details: { errors: err.flatten().fieldErrors },
      requestId,
    };
    res.status(400).json(body);
    return;
  }

  // Unexpected errors — log full details but return a safe message to clients
  logger.error({ err, requestId, path: req.path, method: req.method }, 'Unhandled error');
  const body: ApiError = {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
    requestId,
  };
  res.status(500).json(body);
}
