/**
 * error-handler.test.ts — Unit tests for error handling middleware and error factories.
 */
import { describe, it, expect, vi } from 'vitest';
import { AppError, Errors, errorHandler } from './error-handler.js';
import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

vi.mock('../lib/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

function makeReq(overrides = {}): Request {
  return { headers: {}, path: '/test', method: 'GET', ...overrides } as unknown as Request;
}

function makeRes(): Response {
  const status = vi.fn().mockReturnThis();
  const json = vi.fn().mockReturnThis();
  return { status, json } as unknown as Response;
}

describe('AppError', () => {
  it('sets name, code, message, statusCode', () => {
    const err = new AppError('TEST', 'test error', 422);
    expect(err.name).toBe('AppError');
    expect(err.code).toBe('TEST');
    expect(err.message).toBe('test error');
    expect(err.statusCode).toBe(422);
    expect(err).toBeInstanceOf(Error);
  });

  it('includes optional details', () => {
    const err = new AppError('TEST', 'msg', 400, { field: 'value' });
    expect(err.details).toEqual({ field: 'value' });
  });
});

describe('Errors factory', () => {
  it('creates notFound errors', () => {
    const err = Errors.notFound('student', 's1');
    expect(err.code).toBe('STUDENT_NOT_FOUND');
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe('student not found: s1');
  });

  it('creates unauthorized errors with default reason', () => {
    const err = Errors.unauthorized();
    expect(err.code).toBe('UNAUTHORIZED');
    expect(err.message).toBe('Authentication required');
    expect(err.statusCode).toBe(401);
  });

  it('creates unauthorized errors with custom reason', () => {
    const err = Errors.unauthorized('Token expired');
    expect(err.message).toBe('Token expired');
  });

  it('creates forbidden errors with default reason', () => {
    const err = Errors.forbidden();
    expect(err.code).toBe('FORBIDDEN');
    expect(err.message).toBe('Insufficient permissions');
    expect(err.statusCode).toBe(403);
  });

  it('creates forbidden errors with custom reason', () => {
    const err = Errors.forbidden('Must be teacher');
    expect(err.message).toBe('Must be teacher');
  });

  it('creates badRequest errors', () => {
    const err = Errors.badRequest('Invalid input');
    expect(err.code).toBe('BAD_REQUEST');
    expect(err.statusCode).toBe(400);
  });

  it('creates badRequest errors with details', () => {
    const err = Errors.badRequest('Invalid', { field: 'email' });
    expect(err.details).toEqual({ field: 'email' });
  });

  it('creates conflict errors', () => {
    const err = Errors.conflict('Already exists');
    expect(err.code).toBe('CONFLICT');
    expect(err.statusCode).toBe(409);
  });

  it('creates internal errors with default message', () => {
    const err = Errors.internal();
    expect(err.code).toBe('INTERNAL_ERROR');
    expect(err.message).toBe('An unexpected error occurred');
    expect(err.statusCode).toBe(500);
  });

  it('creates internal errors with custom message', () => {
    const err = Errors.internal('Custom error');
    expect(err.message).toBe('Custom error');
  });
});

describe('errorHandler middleware', () => {
  it('handles AppError and returns structured response', () => {
    const req = makeReq({ headers: { 'x-request-id': 'req-123' } });
    const res = makeRes();
    const err = new AppError('NOT_FOUND', 'Student not found: s1', 404);

    errorHandler(err, req, res, {} as NextFunction);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      code: 'NOT_FOUND',
      message: 'Student not found: s1',
      requestId: 'req-123',
    });
  });

  it('includes details when AppError has them', () => {
    const req = makeReq();
    const res = makeRes();
    const err = new AppError('BAD_REQUEST', 'Invalid', 400, { field: 'email' });

    errorHandler(err, req, res, {} as NextFunction);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ details: { field: 'email' } })
    );
  });

  it('generates requestId when not provided', () => {
    const req = makeReq();
    const res = makeRes();
    const err = new AppError('TEST', 'test', 400);

    errorHandler(err, req, res, {} as NextFunction);

    const body = (res.json as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(body.requestId).toBeDefined();
    expect(body.requestId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('handles ZodError and returns validation errors', () => {
    const req = makeReq({ headers: { 'x-request-id': 'req-456' } });
    const res = makeRes();
    const result = z.object({ name: z.string() }).safeParse({});
    const err = result.error!;

    errorHandler(err, req, res, {} as NextFunction);

    expect(res.status).toHaveBeenCalledWith(400);
    const body = (res.json as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(body.code).toBe('VALIDATION_ERROR');
    expect(body.message).toBe('Request validation failed');
    expect(body.details.errors).toBeDefined();
  });

  it('handles unknown errors with safe message', () => {
    const req = makeReq();
    const res = makeRes();
    const err = new Error('Database connection failed');

    errorHandler(err, req, res, {} as NextFunction);

    expect(res.status).toHaveBeenCalledWith(500);
    const body = (res.json as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(body.code).toBe('INTERNAL_ERROR');
    expect(body.message).toBe('An unexpected error occurred');
  });

  it('handles string errors', () => {
    const req = makeReq();
    const res = makeRes();

    errorHandler('just a string', req, res, {} as NextFunction);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  it('handles null errors', () => {
    const req = makeReq();
    const res = makeRes();

    errorHandler(null, req, res, {} as NextFunction);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});
