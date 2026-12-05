import express, { type NextFunction, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as EmailModule from '../../lib/email.js';
import type { AuthRepository } from '../auth/auth.repository.js';

const env = vi.hoisted(() => ({ NODE_ENV: 'test', JWT_SECRET: 'test-secret-at-least-32-characters-long' }));
vi.mock('../../config/env.js', () => ({ env }));
vi.mock('../../lib/rate-limit.js', () => ({
  clientKey: () => 'key',
  createLimiter: () => (_req: Request, _res: Response, next: NextFunction) => next(),
}));
vi.mock('../../lib/db.js', () => ({ pgPool: {} }));
vi.mock('../../lib/logger.js', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

const mail = vi.hoisted(() => ({ available: true, sendEmail: vi.fn() }));
vi.mock('../../lib/email.js', async (importOriginal) => ({
  escapeHtml: (await importOriginal<typeof EmailModule>()).escapeHtml,
  emailAvailable: () => mail.available,
  sendEmail: mail.sendEmail,
}));

const { createSupportRouter } = await import('./support.router.js');
const { SupportService, SUPPORT_EMAIL } = await import('./support.service.js');
const { errorHandler } = await import('../../middleware/error-handler.js');

type Sent = { to: string; replyTo?: string; subject: string; html: string; text: string };

function server(accountEmail: string, displayName: string | null = 'Mia') {
  const authRepo = {
    findUserById: vi.fn().mockResolvedValue({ id: 'user-1', email: accountEmail, role: 'student' }),
    findDisplayNameByUserId: vi.fn().mockResolvedValue(displayName),
  };
  const app = express();
  app.use(express.json());
  app.use('/api/v1/support', createSupportRouter(new SupportService(authRepo as unknown as AuthRepository)));
  app.use(errorHandler);
  return app;
}

const token = jwt.sign({ sub: 'user-1', role: 'student', studentId: 'student-1', gradeLevel: '3' }, env.JWT_SECRET);
const auth = { Authorization: `Bearer ${token}` };
const sent = (): Sent[] => mail.sendEmail.mock.calls.map(([params]) => params as Sent);

function post(app: express.Express, body: unknown) {
  return request(app).post('/api/v1/support/messages').set(auth).set('User-Agent', 'TestBrowser/1.0').send(body as object);
}

beforeEach(() => {
  mail.available = true;
  mail.sendEmail.mockReset().mockResolvedValue(true);
});

describe('GET /support/contact', () => {
  it('reports that messages can be sent and replies go to the account email', async () => {
    const res = await request(server('parent@example.com')).get('/api/v1/support/contact').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ available: true, replyTo: 'parent@example.com' });
  });

  it('has no reply address for a made-up teacher or demo login address', async () => {
    const res = await request(server('roster-ab12@cognimesh.local')).get('/api/v1/support/contact').set(auth);
    expect(res.body.data.replyTo).toBeNull();
  });

  it('reports unavailable when email is not configured', async () => {
    mail.available = false;
    const res = await request(server('parent@example.com')).get('/api/v1/support/contact').set(auth);
    expect(res.body.data.available).toBe(false);
  });

  it('requires sign-in', async () => {
    expect((await request(server('parent@example.com')).get('/api/v1/support/contact')).status).toBe(401);
  });
});

describe('POST /support/messages', () => {
  it('emails the support inbox with a reply address, then a copy to the account', async () => {
    const res = await post(server('Parent@Example.com'), { kind: 'help', message: '  I forgot which <b>grade</b> I picked & want to change it.  ' });

    expect(res.status).toBe(201);
    const { reference, copySentTo } = res.body.data;
    expect(reference).toMatch(/^CM-[0-9A-F]{6}$/);
    expect(copySentTo).toBe('Parent@Example.com');

    const [toSupport, copy] = sent();
    expect(sent()).toHaveLength(2);
    expect(toSupport).toMatchObject({ to: SUPPORT_EMAIL, replyTo: 'Parent@Example.com' });
    expect(toSupport!.subject).toBe(`[CogniMesh help] ${reference} from Mia`);
    expect(toSupport!.html).toContain('I forgot which &lt;b&gt;grade&lt;/b&gt; I picked &amp; want to change it.');
    expect(toSupport!.html).not.toContain('<b>grade</b>');
    expect(toSupport!.text).toContain('I forgot which <b>grade</b> I picked & want to change it.\n');
    expect(toSupport!.text).toContain('Account: student, grade 3');
    expect(toSupport!.text).toContain('Account id: user-1');
    expect(toSupport!.text).toContain('Browser: TestBrowser/1.0');

    expect(copy).toMatchObject({ to: 'Parent@Example.com', subject: `We got your message (${reference})` });
    expect(copy!.replyTo).toBeUndefined();
    expect(copy!.text).toContain("It was sent from Mia's CogniMesh account:");
    expect(copy!.html).toContain('&lt;b&gt;grade&lt;/b&gt;');
  });

  it('labels feedback as feedback', async () => {
    await post(server('parent@example.com'), { kind: 'feedback', message: 'The new graphs are great.' });
    expect(sent()[0]!.subject).toMatch(/^\[CogniMesh feedback\] CM-[0-9A-F]{6} from Mia$/);
    expect(sent()[1]!.text).toContain('Thanks for your feedback.');
  });

  it('escapes the display name', async () => {
    await post(server('parent@example.com', '<img src=x>'), { kind: 'feedback', message: 'Hello there, team.' });
    expect(sent()[0]!.html).toContain('from &lt;img src=x&gt;');
    expect(sent()[1]!.html).toContain('&lt;img src=x&gt;&#39;s CogniMesh account');
  });

  it('sends no reply address and no copy for a teacher-made login', async () => {
    const res = await post(server('roster-ab12@cognimesh.local'), { kind: 'feedback', message: 'I like the stars.' });
    expect(res.status).toBe(201);
    expect(res.body.data.copySentTo).toBeNull();
    expect(sent()).toHaveLength(1);
    expect(sent()[0]!.replyTo).toBeUndefined();
    expect(sent()[0]!.text).toContain('Reply to: No reply address');
  });

  it('fails with 503 and sends no copy when the support email fails', async () => {
    mail.sendEmail.mockResolvedValueOnce(false);
    const res = await post(server('parent@example.com'), { kind: 'help', message: 'Something is not working.' });
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('EMAIL_UNAVAILABLE');
    expect(sent()).toHaveLength(1);
  });

  it('fails with 503 without trying when email is not configured', async () => {
    mail.available = false;
    const res = await post(server('parent@example.com'), { kind: 'help', message: 'Something is not working.' });
    expect(res.status).toBe(503);
    expect(sent()).toHaveLength(0);
  });

  it('still succeeds when only the copy fails', async () => {
    mail.sendEmail.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const res = await post(server('parent@example.com'), { kind: 'help', message: 'Something is not working.' });
    expect(res.status).toBe(201);
    expect(res.body.data.copySentTo).toBeNull();
  });

  it.each([
    ['a message under 10 characters after trimming', { kind: 'help', message: '   too short   ' }],
    ['a message over 2,000 characters', { kind: 'help', message: 'x'.repeat(2001) }],
    ['an unknown kind', { kind: 'complaint', message: 'This is long enough.' }],
    ['no message', { kind: 'help' }],
  ])('refuses %s', async (_case, body) => {
    const res = await post(server('parent@example.com'), body);
    expect(res.status).toBe(400);
    expect(sent()).toHaveLength(0);
  });

  it('requires sign-in', async () => {
    const res = await request(server('parent@example.com')).post('/api/v1/support/messages').send({ kind: 'help', message: 'Hello there, team.' });
    expect(res.status).toBe(401);
    expect(sent()).toHaveLength(0);
  });
});
