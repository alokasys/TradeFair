/**
 * Serving and claiming questions against the real Postgres schema (V12, V13).
 * Fixtures live in a transaction that is rolled back.
 * Prerequisites: docker compose up -d postgres, migrations applied
 * Run: npm run test:int
 */
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';

import { SessionRepository } from '../modules/session/session.repository.js';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
let client: pg.PoolClient;
let repo: SessionRepository;
let sessionId: string;

beforeEach(async () => {
  client = await pool.connect();
  await client.query('BEGIN');
  // Mongo is only used by response recording, which these tests don't touch.
  repo = new SessionRepository(client as unknown as pg.Pool, null as never);

  const user = await client.query<{ id: string }>("INSERT INTO users (email, role) VALUES ($1, 'student') RETURNING id", [
    `claim-${randomUUID()}@test.local`,
  ]);
  const student = await client.query<{ id: string }>(
    "INSERT INTO students (user_id, display_name, grade_level) VALUES ($1, 'Claimer', '2') RETURNING id",
    [user.rows[0]!.id]
  );
  const skill = await client.query<{ id: string }>('SELECT id FROM skills LIMIT 1');
  const session = await client.query<{ id: string }>(
    "INSERT INTO sessions (student_id, skill_id, session_type) VALUES ($1, $2, 'practice') RETURNING id",
    [student.rows[0]!.id, skill.rows[0]!.id]
  );
  sessionId = session.rows[0]!.id;
});

afterEach(async () => {
  await client.query('ROLLBACK');
  client.release();
});

afterAll(() => pool.end());

describe('serving and claiming questions', () => {
  it('serves a question and claims it exactly once, recording it as answered', async () => {
    expect(await repo.serveQuestion(sessionId, 'q_served')).toBe('q_served');

    expect(await repo.claimCurrentQuestion(sessionId, 'q_served')).toBe(true);
    expect(await repo.claimCurrentQuestion(sessionId, 'q_served')).toBe(false);
    expect(await repo.getQuestionState(sessionId)).toEqual({
      status: 'active',
      currentQuestionId: null,
      answeredQuestionIds: ['q_served'],
    });
  });

  it('refuses a question the session did not serve, leaving the served one claimable', async () => {
    await repo.serveQuestion(sessionId, 'q_served');

    expect(await repo.claimCurrentQuestion(sessionId, 'q_other')).toBe(false);
    expect(await repo.claimCurrentQuestion(sessionId, 'q_served')).toBe(true);
  });

  it('keeps the first of two concurrent serves, so both callers serve the same question', async () => {
    expect(await repo.serveQuestion(sessionId, 'q_first')).toBe('q_first');
    expect(await repo.serveQuestion(sessionId, 'q_second')).toBe('q_first');
  });

  it('never serves an already-answered question again', async () => {
    await repo.serveQuestion(sessionId, 'q_done');
    await repo.claimCurrentQuestion(sessionId, 'q_done');

    expect(await repo.serveQuestion(sessionId, 'q_done')).toBeNull();
  });

  it('a released claim can be answered again', async () => {
    await repo.serveQuestion(sessionId, 'q_served');
    await repo.claimCurrentQuestion(sessionId, 'q_served');
    await repo.releaseClaim(sessionId, 'q_served');

    expect(await repo.getQuestionState(sessionId)).toEqual({
      status: 'active',
      currentQuestionId: 'q_served',
      answeredQuestionIds: [],
    });
    expect(await repo.claimCurrentQuestion(sessionId, 'q_served')).toBe(true);
  });

  it('a release after a newer question was served returns the old one to the pool without displacing the new one', async () => {
    await repo.serveQuestion(sessionId, 'q_old');
    await repo.claimCurrentQuestion(sessionId, 'q_old');
    await repo.serveQuestion(sessionId, 'q_new');
    await repo.releaseClaim(sessionId, 'q_old');

    expect(await repo.getQuestionState(sessionId)).toEqual({
      status: 'active',
      currentQuestionId: 'q_new',
      answeredQuestionIds: [],
    });
  });

  it('refuses everything on a session with nothing served, or no longer active', async () => {
    expect(await repo.claimCurrentQuestion(sessionId, 'q_served')).toBe(false);

    await repo.serveQuestion(sessionId, 'q_served');
    await client.query("UPDATE sessions SET status = 'completed' WHERE id = $1", [sessionId]);
    expect(await repo.claimCurrentQuestion(sessionId, 'q_served')).toBe(false);
  });

  it('drops a waited-on question only if it is still the one waited on', async () => {
    await repo.serveQuestion(sessionId, 'q_old');
    await repo.dropCurrentQuestion(sessionId, 'q_other');
    expect((await repo.getQuestionState(sessionId)).currentQuestionId).toBe('q_old');

    await repo.dropCurrentQuestion(sessionId, 'q_old');
    expect((await repo.getQuestionState(sessionId)).currentQuestionId).toBeNull();
  });
});
