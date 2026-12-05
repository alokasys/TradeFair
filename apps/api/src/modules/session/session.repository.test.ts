import { describe, expect, it, vi, type Mock } from 'vitest';
import type { Pool } from 'pg';
import type { Db, Collection } from 'mongodb';
import crypto from 'node:crypto';

import { SessionRepository, type CreateSessionParams } from './session.repository.js';

/* ---- helpers ---- */

function makePool(queryHandler: (sql: string, params?: unknown[]) => Promise<unknown>) {
  const query = vi.fn(queryHandler);
  const connect = vi.fn().mockResolvedValue({
    query: vi.fn(queryHandler),
    release: vi.fn(),
  });
  return { query, connect } as unknown as Pool;
}

function makeMongo(collections: Record<string, Record<string, unknown>>) {
  const collection = vi.fn((name: string) => {
    const methods = collections[name] ?? {};
    return {
      insertOne: methods.insertOne ?? vi.fn().mockResolvedValue({ insertedId: 'test-id' }),
      countDocuments: methods.countDocuments ?? vi.fn().mockResolvedValue(0),
      find: methods.find ?? vi.fn().mockReturnValue({ sort: vi.fn().mockReturnThis(), toArray: vi.fn().mockResolvedValue([]) }),
      distinct: methods.distinct ?? vi.fn().mockResolvedValue([]),
      ...methods,
    } as unknown as Collection;
  });
  return { collection } as unknown as Db;
}

const baseParams: CreateSessionParams = {
  studentId: 'student-1',
  skillId: 'skill-1',
  sessionType: 'learning',
  assignmentId: null,
  meshScoreStart: 50,
  thetaStart: 0,
};

const makeSession = (overrides: Record<string, unknown> = {}) => ({
  id: 'session-1',
  studentId: 'student-1',
  skillId: 'skill-1',
  sessionType: 'learning',
  status: 'active',
  assignmentId: null,
  startedAt: new Date(),
  completedAt: null,
  questionsAnswered: 0,
  correctCount: 0,
  meshScoreStart: 50,
  meshScoreEnd: null,
  thetaStart: 0,
  thetaEnd: null,
  ...overrides,
});

/* ---- tests ---- */

describe('hashStudentId (via recordResponse)', () => {
  it('hashes studentId with HMAC-SHA256 using JWT_SECRET', async () => {
    // Use the actual JWT_SECRET from the environment (falls back to 'dev' in test mode).
    const secret = process.env.JWT_SECRET ?? 'dev';
    const expected = crypto
      .createHmac('sha256', secret)
      .update('student-1')
      .digest('hex')
      .substring(0, 24);

    const mongoCollect = vi.fn();
    const mongo = makeMongo({
      session_responses: {
        insertOne: mongoCollect,
      },
    });
    const pool = makePool(async () => ({}));
    const repo = new SessionRepository(pool, mongo);

    await repo.recordResponse({
      sessionId: 's1',
      studentId: 'student-1',
      skillId: 'skill-1',
      questionId: 'q1',
      answer: 'a',
      isCorrect: true,
      timeToAnswerMs: 5000,
      hintUsed: false,
      meshScoreBefore: 50,
      meshScoreAfter: 55,
      thetaBefore: 0,
      thetaAfter: 0.5,
      irtParams: { a: 1, b: 0, c: 0.25 },
    });

    const doc = (mongoCollect as Mock).mock.calls[0]![0];
    expect(doc.studentIdHash).toBe(expected);
    // Raw studentId should NOT be in the mongo doc
    expect(doc.studentId).toBeUndefined();
  });
});

describe('SessionRepository.findActiveSession', () => {
  it('returns the active session for a student', async () => {
    const session = makeSession();
    const pool = makePool(async (sql) => {
      if (sql.includes('FROM sessions')) return { rows: [session] };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.findActiveSession('student-1');

    expect(result).toEqual(session);
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE student_id = $1 AND status = 'active'"),
      ['student-1']
    );
  });

  it('returns null when no active session exists', async () => {
    const pool = makePool(async () => ({ rows: [] }));
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.findActiveSession('student-1');

    expect(result).toBeNull();
  });
});

describe('SessionRepository.createSession', () => {
  it('creates a new session and aborts any active one', async () => {
    const created = makeSession();
    const clientQuery = vi.fn((sql: string) => {
      if (sql === 'BEGIN') return Promise.resolve();
      if (sql.includes('pg_advisory_xact_lock')) return Promise.resolve();
      if (sql.includes('UPDATE sessions SET status =')) return Promise.resolve();
      if (sql.includes('INSERT INTO sessions')) return Promise.resolve({ rows: [created] });
      if (sql === 'COMMIT') return Promise.resolve();
      return Promise.resolve({ rows: [] });
    });
    const client = { query: clientQuery, release: vi.fn() };
    const pool = {
      connect: vi.fn().mockResolvedValue(client),
      query: vi.fn(),
    } as unknown as Pool;

    const mongo = makeMongo({});
    const repo = new SessionRepository(pool, mongo);

    const result = await repo.createSession(baseParams);

    expect(result).toEqual(created);
    expect(clientQuery).toHaveBeenCalledWith('BEGIN');
    expect(clientQuery).toHaveBeenCalledWith(expect.stringContaining('pg_advisory_xact_lock'), ['student-1']);
    expect(clientQuery).toHaveBeenCalledWith(expect.stringContaining("status = 'abandoned'"), ['student-1']);
    expect(clientQuery).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO sessions'), expect.arrayContaining(['student-1']));
    expect(clientQuery).toHaveBeenCalledWith('COMMIT');
  });

  it('rolls back and rethrows on error', async () => {
    const clientQuery = vi.fn((sql: string) => {
      if (sql === 'BEGIN') return Promise.resolve();
      if (sql.includes('pg_advisory_xact_lock')) return Promise.resolve();
      if (sql.includes('INSERT INTO sessions')) throw new Error('unique_violation');
      if (sql === 'ROLLBACK') return Promise.resolve();
      return Promise.resolve({ rows: [] });
    });
    const client = { query: clientQuery, release: vi.fn() };
    const pool = {
      connect: vi.fn().mockResolvedValue(client),
      query: vi.fn(),
    } as unknown as Pool;

    const mongo = makeMongo({});
    const repo = new SessionRepository(pool, mongo);

    await expect(repo.createSession(baseParams)).rejects.toThrow('unique_violation');
    expect(clientQuery).toHaveBeenCalledWith('ROLLBACK');
    expect(client.release).toHaveBeenCalled();
  });

  it('releases the client in the finally block on success', async () => {
    const clientQuery = vi.fn((sql: string) => {
      if (sql === 'BEGIN') return Promise.resolve();
      if (sql.includes('pg_advisory_xact_lock')) return Promise.resolve();
      if (sql.includes('INSERT INTO sessions')) return Promise.resolve({ rows: [makeSession()] });
      if (sql === 'COMMIT') return Promise.resolve();
      return Promise.resolve({ rows: [] });
    });
    const client = { query: clientQuery, release: vi.fn() };
    const pool = {
      connect: vi.fn().mockResolvedValue(client),
      query: vi.fn(),
    } as unknown as Pool;

    const mongo = makeMongo({});
    const repo = new SessionRepository(pool, mongo);

    await repo.createSession(baseParams);
    expect(client.release).toHaveBeenCalled();
  });

  it('creates session with assignment ID when provided', async () => {
    const clientQuery = vi.fn((sql: string) => {
      if (sql === 'BEGIN') return Promise.resolve();
      if (sql.includes('pg_advisory_xact_lock')) return Promise.resolve();
      if (sql.includes('INSERT INTO sessions')) {
        return Promise.resolve({ rows: [makeSession({ assignmentId: 'assign-1' })] });
      }
      if (sql === 'COMMIT') return Promise.resolve();
      return Promise.resolve({ rows: [] });
    });
    const client = { query: clientQuery, release: vi.fn() };
    const pool = {
      connect: vi.fn().mockResolvedValue(client),
      query: vi.fn(),
    } as unknown as Pool;

    const mongo = makeMongo({});
    const repo = new SessionRepository(pool, mongo);

    await repo.createSession({ ...baseParams, assignmentId: 'assign-1' });
    expect(clientQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO sessions'),
      expect.arrayContaining(['assign-1'])
    );
  });
});

describe('SessionRepository.findSessionById', () => {
  it('returns the session when found', async () => {
    const session = makeSession();
    const pool = makePool(async (sql) => {
      if (sql.includes('FROM sessions')) return { rows: [session] };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.findSessionById('session-1');
    expect(result).toEqual(session);
  });

  it('returns null when not found', async () => {
    const pool = makePool(async () => ({ rows: [] }));
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.findSessionById('missing');
    expect(result).toBeNull();
  });
});

describe('SessionRepository.getQuestionState', () => {
  it('returns question state from session', async () => {
    const state = {
      status: 'active',
      currentQuestionId: 'q1',
      answeredQuestionIds: ['q2', 'q3'],
    };
    const pool = makePool(async (sql) => {
      if (sql.includes('FROM sessions')) return { rows: [state] };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.getQuestionState('session-1');
    expect(result).toEqual(state);
  });

  it('returns defaults when session not found', async () => {
    const pool = makePool(async () => ({ rows: [] }));
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.getQuestionState('missing');
    expect(result).toEqual({ status: null, currentQuestionId: null, answeredQuestionIds: [] });
  });
});

describe('SessionRepository.serveQuestion', () => {
  it('claims the question if session is idle and returns the id', async () => {
    const pool = makePool(async (sql) => {
      if (sql.includes('UPDATE sessions')) return { rowCount: 1 };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.serveQuestion('session-1', 'q1');
    expect(result).toBe('q1');
  });

  it('returns existing current question when update races (rowCount 0)', async () => {
    const pool = makePool(async (sql) => {
      if (sql.includes('UPDATE sessions')) return { rowCount: 0 };
      if (sql.includes('FROM sessions')) return { rows: [{ currentQuestionId: 'q2' }] };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.serveQuestion('session-1', 'q1');
    expect(result).toBe('q2');
  });

  it('returns null when no current question after race', async () => {
    const pool = makePool(async (sql) => {
      if (sql.includes('UPDATE sessions')) return { rowCount: 0 };
      if (sql.includes('FROM sessions')) return { rows: [{ currentQuestionId: null }] };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.serveQuestion('session-1', 'q1');
    expect(result).toBeNull();
  });
});

describe('SessionRepository.dropCurrentQuestion', () => {
  it('clears current_question_id for the matching question', async () => {
    const pool = makePool(async (sql) => {
      if (sql.includes('UPDATE sessions')) return { rowCount: 1 };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    await repo.dropCurrentQuestion('session-1', 'q1');
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('current_question_id = NULL'),
      ['session-1', 'q1']
    );
  });
});

describe('SessionRepository.claimCurrentQuestion', () => {
  it('returns true when the question is claimed', async () => {
    const pool = makePool(async (sql) => {
      if (sql.includes('UPDATE sessions')) return { rowCount: 1 };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.claimCurrentQuestion('session-1', 'q1');
    expect(result).toBe(true);
  });

  it('returns false when session is not waiting on the question', async () => {
    const pool = makePool(async (sql) => {
      if (sql.includes('UPDATE sessions')) return { rowCount: 0 };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.claimCurrentQuestion('session-1', 'q1');
    expect(result).toBe(false);
  });

  it('appends the question to answered_question_ids', async () => {
    const pool = makePool(async (sql) => {
      if (sql.includes('UPDATE sessions')) return { rowCount: 1 };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    await repo.claimCurrentQuestion('session-1', 'q1');
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('array_append'),
      ['session-1', 'q1']
    );
  });
});

describe('SessionRepository.releaseClaim', () => {
  it('removes the question from answered and restores as current', async () => {
    const pool = makePool(async (sql) => {
      if (sql.includes('UPDATE sessions')) return { rowCount: 0 };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    await repo.releaseClaim('session-1', 'q1');
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('array_remove'),
      ['session-1', 'q1']
    );
  });
});

describe('SessionRepository.hasResponse', () => {
  it('returns true when a response exists', async () => {
    const mongo = makeMongo({
      session_responses: {
        countDocuments: vi.fn().mockResolvedValue(1),
      },
    });
    const repo = new SessionRepository(null as unknown as Pool, mongo);

    const result = await repo.hasResponse('session-1', 'q1');
    expect(result).toBe(true);

    const col = mongo.collection as Mock;
    expect(col).toHaveBeenCalledWith('session_responses');
  });

  it('returns false when no response exists', async () => {
    const mongo = makeMongo({
      session_responses: {
        countDocuments: vi.fn().mockResolvedValue(0),
      },
    });
    const repo = new SessionRepository(null as unknown as Pool, mongo);

    const result = await repo.hasResponse('session-1', 'q1');
    expect(result).toBe(false);
  });
});

describe('SessionRepository.recordResponse', () => {
  it('writes to MongoDB and updates PostgreSQL counters', async () => {
    const insertOne = vi.fn().mockResolvedValue({ insertedId: 'resp-1' });
    const mongo = makeMongo({
      session_responses: { insertOne },
    });
    const poolQuery = vi.fn().mockResolvedValue({});
    const pool = { query: poolQuery } as unknown as Pool;
    const repo = new SessionRepository(pool, mongo);

    await repo.recordResponse({
      sessionId: 's1',
      studentId: 'student-1',
      skillId: 'skill-1',
      questionId: 'q1',
      answer: 'a',
      isCorrect: true,
      timeToAnswerMs: 5000,
      hintUsed: false,
      meshScoreBefore: 50,
      meshScoreAfter: 55,
      thetaBefore: 0,
      thetaAfter: 0.5,
      irtParams: { a: 1, b: 0, c: 0.25 },
    });

    expect(insertOne).toHaveBeenCalled();
    expect(poolQuery).toHaveBeenCalledWith(
      expect.stringContaining('questions_answered = questions_answered + 1'),
      ['s1', true]
    );
  });

  it('records hintUsed flag in MongoDB document', async () => {
    const insertOne = vi.fn().mockResolvedValue({ insertedId: 'resp-1' });
    const mongo = makeMongo({
      session_responses: { insertOne },
    });
    const pool = { query: vi.fn().mockResolvedValue({}) } as unknown as Pool;
    const repo = new SessionRepository(pool, mongo);

    await repo.recordResponse({
      sessionId: 's1',
      studentId: 'student-1',
      skillId: 'skill-1',
      questionId: 'q1',
      answer: 'a',
      isCorrect: false,
      timeToAnswerMs: 3000,
      hintUsed: true,
      meshScoreBefore: 50,
      meshScoreAfter: 51,
      thetaBefore: 0,
      thetaAfter: 0.1,
      irtParams: { a: 1, b: 0, c: 0.25 },
    });

    const doc = (insertOne as Mock).mock.calls[0]![0];
    expect(doc.hintUsed).toBe(true);
  });

  it('increments correct_count only when isCorrect is true', async () => {
    const poolQuery = vi.fn().mockResolvedValue({});
    const pool = { query: poolQuery } as unknown as Pool;
    const mongo = makeMongo({});
    const repo = new SessionRepository(pool, mongo);

    await repo.recordResponse({
      sessionId: 's1',
      studentId: 'student-1',
      skillId: 'skill-1',
      questionId: 'q1',
      answer: 'wrong',
      isCorrect: false,
      timeToAnswerMs: 5000,
      hintUsed: false,
      meshScoreBefore: 50,
      meshScoreAfter: 49,
      thetaBefore: 0,
      thetaAfter: -0.1,
      irtParams: { a: 1, b: 0, c: 0.25 },
    });

    expect(poolQuery).toHaveBeenCalledWith(
      expect.stringContaining("CASE WHEN $2 THEN 1 ELSE 0 END"),
      ['s1', false]
    );
  });
});

describe('SessionRepository.completeSession', () => {
  it('marks session completed with final scores', async () => {
    const completed = makeSession({
      status: 'completed',
      meshScoreEnd: 75,
      thetaEnd: 1.2,
      completedAt: new Date(),
    });
    const pool = makePool(async (sql) => {
      if (sql.includes('UPDATE sessions')) return { rows: [completed] };
      return { rows: [] };
    });
    const repo = new SessionRepository(pool, null as unknown as Db);

    const result = await repo.completeSession({
      sessionId: 'session-1',
      meshScoreEnd: 75,
      thetaEnd: 1.2,
    });

    expect(result).toEqual(completed);
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("status = 'completed'"),
      ['session-1', 75, 1.2]
    );
  });
});

describe('SessionRepository.getSessionResponses', () => {
  it('returns responses sorted by timestamp', async () => {
    const docs = [
      { questionId: 'q1', isCorrect: true, timeToAnswerMs: 3000, irtParams: { a: 1, b: 0, c: 0.25 } },
      { questionId: 'q2', isCorrect: false, timeToAnswerMs: 5000, irtParams: { a: 2, b: 0.5, c: 0.1 } },
    ];
    const findFn = vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue(docs),
    });
    const mongo = makeMongo({
      session_responses: { find: findFn },
    });
    const repo = new SessionRepository(null as unknown as Pool, mongo);

    const result = await repo.getSessionResponses('session-1');

    expect(result).toEqual(docs);
    expect(findFn).toHaveBeenCalledWith({ sessionId: 'session-1' }, expect.objectContaining({ projection: expect.any(Object) }));
  });

  it('defaults irtParams when missing from document', async () => {
    const docs = [{ questionId: 'q1', isCorrect: true, timeToAnswerMs: 3000 }];
    const findFn = vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue(docs),
    });
    const mongo = makeMongo({
      session_responses: { find: findFn },
    });
    const repo = new SessionRepository(null as unknown as Pool, mongo);

    const result = await repo.getSessionResponses('session-1');
    expect(result[0]!.irtParams).toEqual({ a: 1.0, b: 0.0, c: 0.25 });
  });

  it('returns empty array when no responses exist', async () => {
    const findFn = vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue([]),
    });
    const mongo = makeMongo({
      session_responses: { find: findFn },
    });
    const repo = new SessionRepository(null as unknown as Pool, mongo);

    const result = await repo.getSessionResponses('session-1');
    expect(result).toEqual([]);
  });
});
