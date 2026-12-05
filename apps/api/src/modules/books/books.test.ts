import express, { type NextFunction, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ NODE_ENV: 'test', JWT_SECRET: 'test-secret-at-least-32-characters-long' }));
vi.mock('../../config/env.js', () => ({ env }));
vi.mock('../../lib/rate-limit.js', () => ({
  clientKey: () => 'key',
  createLimiter: () => (_req: Request, _res: Response, next: NextFunction) => next(),
}));
vi.mock('../../lib/db.js', () => ({ pgPool: {} }));
vi.mock('../../lib/logger.js', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock('./book-catalog.js', () => ({ BOOK_CHAPTERS: { 'the-tale-of-peter-rabbit': 1, 'alices-adventures-in-wonderland': 12 } }));

const { createBooksRouter } = await import('./books.router.js');
const { BookProgressService } = await import('./books.service.js');
const { errorHandler } = await import('../../middleware/error-handler.js');

const query = vi.fn();
const app = express();
app.use(express.json());
app.use('/api/v1/books', createBooksRouter(new BookProgressService({ query } as never)));
app.use(errorHandler);

const bearer = (claims: Record<string, unknown>) => ({ Authorization: `Bearer ${jwt.sign({ sub: 'user-1', ...claims }, env.JWT_SECRET)}` });
const premium = bearer({ role: 'student', studentId: 'student-1', isPremium: true, gradeLevel: '4' });
const free = bearer({ role: 'student', studentId: 'student-1', isPremium: false, gradeLevel: '4' });
const teacher = bearer({ role: 'teacher' });

const row = {
  bookId: 'alices-adventures-in-wonderland',
  chapter: 2,
  block: 14,
  percent: 21,
  startedAt: '2026-12-05T10:00:00.000Z',
  updatedAt: '2026-12-05T10:05:00.000Z',
  finishedAt: null,
};
const put = (bookId: string, body: object, auth = premium) =>
  request(app).put(`/api/v1/books/${bookId}/progress`).set(auth).send(body);

beforeEach(() => {
  query.mockReset().mockResolvedValue({ rows: [row] });
});

describe('GET /books/progress', () => {
  it("returns the premium student's own books", async () => {
    const res = await request(app).get('/api/v1/books/progress').set(premium);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([row]);
    expect(query.mock.calls[0]![1]).toEqual(['student-1']);
  });

  it('needs a token', async () => {
    expect((await request(app).get('/api/v1/books/progress')).status).toBe(401);
  });

  it('is premium only', async () => {
    const res = await request(app).get('/api/v1/books/progress').set(free);
    expect(res.status).toBe(403);
    expect(res.body.message).toBe('The Library is part of CogniMesh Premium');
    expect(query).not.toHaveBeenCalled();
  });

  it('keeps no place for staff', async () => {
    expect((await request(app).get('/api/v1/books/progress').set(teacher)).status).toBe(403);
  });
});

describe('PUT /books/:bookId/progress', () => {
  it("saves the student's place", async () => {
    const res = await put('alices-adventures-in-wonderland', { chapter: 2, block: 14, percent: 21 });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(row);
    expect(query.mock.calls[0]![1]).toEqual(['student-1', 'alices-adventures-in-wonderland', 2, 14, 21, false]);
  });

  it('passes finishing on', async () => {
    await put('the-tale-of-peter-rabbit', { chapter: 0, block: 61, percent: 100, finished: true });
    expect(query.mock.calls[0]![1]).toEqual(['student-1', 'the-tale-of-peter-rabbit', 0, 61, 100, true]);
    expect(query.mock.calls[0]![0]).toContain('COALESCE(book_progress.finished_at, EXCLUDED.finished_at)');
  });

  it('refuses a book that is not in the Library', async () => {
    const res = await put('not-a-book', { chapter: 0, block: 0, percent: 0 });
    expect(res.status).toBe(404);
    expect((await put('constructor', { chapter: 0, block: 0, percent: 0 })).status).toBe(404);
    expect(query).not.toHaveBeenCalled();
  });

  it('refuses a chapter past the end of the book', async () => {
    const res = await put('the-tale-of-peter-rabbit', { chapter: 1, block: 0, percent: 0 });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('This book has 1 chapters');
  });

  it('validates the place', async () => {
    for (const body of [{ chapter: -1, block: 0, percent: 0 }, { chapter: 0, block: 0, percent: 101 }, { chapter: 0, block: 1.5, percent: 3 }, {}]) {
      expect((await put('alices-adventures-in-wonderland', body)).status).toBe(400);
    }
    expect(query).not.toHaveBeenCalled();
  });

  it('is premium only', async () => {
    expect((await put('alices-adventures-in-wonderland', { chapter: 0, block: 0, percent: 0 }, free)).status).toBe(403);
    expect((await put('alices-adventures-in-wonderland', { chapter: 0, block: 0, percent: 0 }, teacher)).status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });
});
