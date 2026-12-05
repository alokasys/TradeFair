import crypto from 'node:crypto';
import type { Pool } from 'pg';
import type { Db } from 'mongodb';
import type { Session } from '@cognimesh/shared-types';

/**
 * Hash studentId before storing in MongoDB for FERPA compliance.
 * If the MongoDB backup leaks, studentId can't be linked to real students
 * without the API's JWT_SECRET (used as the hash key).
 */
function hashStudentId(studentId: string): string {
  return crypto.createHmac('sha256', process.env['JWT_SECRET'] ?? 'dev')
    .update(studentId)
    .digest('hex')
    .substring(0, 24); // 24 hex chars = 96 bits — enough for uniqueness
}

export interface CreateSessionParams {
  studentId: string;
  skillId: string;
  sessionType: string;
  assignmentId: string | null;
  meshScoreStart: number;
  thetaStart: number;
}

export class SessionRepository {
  constructor(
    private readonly pool: Pool,
    private readonly mongo: Db
  ) {}

  async findActiveSession(studentId: string): Promise<Session | null> {
    const result = await this.pool.query<Session>(
      `SELECT
         id, student_id as "studentId", skill_id as "skillId",
         session_type as "sessionType", status,
         assignment_id as "assignmentId",
         started_at as "startedAt", completed_at as "completedAt",
         questions_answered as "questionsAnswered",
         correct_count as "correctCount",
         mesh_score_start as "meshScoreStart",
         mesh_score_end as "meshScoreEnd",
         theta_start as "thetaStart", theta_end as "thetaEnd"
       FROM sessions
       WHERE student_id = $1 AND status = 'active'`,
      [studentId]
    );
    return result.rows[0] ?? null;
  }

  async createSession(params: CreateSessionParams): Promise<Session> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Serialize concurrent session-starts for the same student (e.g. React
      // Strict Mode double-firing the start effect, or a fast double-click)
      // so "abandon the old active session, then insert the new one" can't
      // race with itself and violate sessions_active_student_idx — without
      // this lock, two concurrent callers can both see no active session to
      // abandon and both try to insert one.
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [params.studentId]);

      await client.query(
        `UPDATE sessions SET status = 'abandoned', completed_at = NOW()
         WHERE student_id = $1 AND status = 'active'`,
        [params.studentId]
      );

      const result = await client.query<Session>(
        `INSERT INTO sessions
           (student_id, skill_id, session_type, assignment_id,
            mesh_score_start, theta_start)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING
           id, student_id as "studentId", skill_id as "skillId",
           session_type as "sessionType", status,
           assignment_id as "assignmentId",
           started_at as "startedAt", completed_at as "completedAt",
           questions_answered as "questionsAnswered",
           correct_count as "correctCount",
           mesh_score_start as "meshScoreStart",
           mesh_score_end as "meshScoreEnd",
           theta_start as "thetaStart", theta_end as "thetaEnd"`,
        [
          params.studentId,
          params.skillId,
          params.sessionType,
          params.assignmentId,
          params.meshScoreStart,
          params.thetaStart,
        ]
      );
      await client.query('COMMIT');
      return result.rows[0]!;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async findSessionById(sessionId: string): Promise<Session | null> {
    const result = await this.pool.query<Session>(
      `SELECT
         id, student_id as "studentId", skill_id as "skillId",
         session_type as "sessionType", status,
         assignment_id as "assignmentId",
         started_at as "startedAt", completed_at as "completedAt",
         questions_answered as "questionsAnswered",
         correct_count as "correctCount",
         mesh_score_start as "meshScoreStart",
         mesh_score_end as "meshScoreEnd",
         theta_start as "thetaStart", theta_end as "thetaEnd"
       FROM sessions
       WHERE id = $1`,
      [sessionId]
    );
    return result.rows[0] ?? null;
  }

  async getQuestionState(
    sessionId: string
  ): Promise<{ status: string | null; currentQuestionId: string | null; answeredQuestionIds: string[] }> {
    const result = await this.pool.query<{
      status: string;
      currentQuestionId: string | null;
      answeredQuestionIds: string[];
    }>(
      `SELECT status, current_question_id as "currentQuestionId", answered_question_ids as "answeredQuestionIds"
       FROM sessions WHERE id = $1`,
      [sessionId]
    );
    return result.rows[0] ?? { status: null, currentQuestionId: null, answeredQuestionIds: [] };
  }

  /**
   * Makes `questionId` the question the session waits on, unless it already
   * waits on one (a concurrent request served it first) or `questionId` was
   * already graded here. Returns the question the session ends up waiting on,
   * so concurrent callers all serve the same one.
   */
  async serveQuestion(sessionId: string, questionId: string): Promise<string | null> {
    const result = await this.pool.query(
      `UPDATE sessions SET current_question_id = $2
       WHERE id = $1 AND status = 'active' AND current_question_id IS NULL
         AND NOT ($2 = ANY(answered_question_ids))`,
      [sessionId, questionId]
    );
    if (result.rowCount === 1) return questionId;
    return (await this.getQuestionState(sessionId)).currentQuestionId;
  }

  /** Stops waiting on a question that no longer exists or was retired. */
  async dropCurrentQuestion(sessionId: string, questionId: string): Promise<void> {
    await this.pool.query('UPDATE sessions SET current_question_id = NULL WHERE id = $1 AND current_question_id = $2', [
      sessionId,
      questionId,
    ]);
  }

  /**
   * Claims the question the session is waiting on and records it as graded,
   * so it is graded exactly once. False if this session isn't waiting on it:
   * never served here, already answered, or a concurrent submit got it first.
   */
  async claimCurrentQuestion(sessionId: string, questionId: string): Promise<boolean> {
    const result = await this.pool.query(
      `UPDATE sessions
       SET current_question_id = NULL, answered_question_ids = array_append(answered_question_ids, $2)
       WHERE id = $1 AND status = 'active' AND current_question_id = $2`,
      [sessionId, questionId]
    );
    return result.rowCount === 1;
  }

  /**
   * Undoes a claim whose response was never recorded. The question goes back
   * to the pool, and is waited on again unless a newer one already is.
   */
  async releaseClaim(sessionId: string, questionId: string): Promise<void> {
    await this.pool.query(
      `UPDATE sessions
       SET answered_question_ids = array_remove(answered_question_ids, $2),
           current_question_id = COALESCE(current_question_id, $2)
       WHERE id = $1`,
      [sessionId, questionId]
    );
  }

  async hasResponse(sessionId: string, questionId: string): Promise<boolean> {
    return (await this.mongo.collection('session_responses').countDocuments({ sessionId, questionId }, { limit: 1 })) > 0;
  }

  async recordResponse(params: {
    sessionId: string;
    studentId: string;
    skillId: string;
    questionId: string;
    answer: string | string[];
    isCorrect: boolean;
    timeToAnswerMs: number;
    hintUsed: boolean;
    meshScoreBefore: number;
    meshScoreAfter: number;
    thetaBefore: number;
    thetaAfter: number;
    irtParams: { a: number; b: number; c: number };
  }): Promise<void> {
    // Write to MongoDB with hashed studentId for FERPA compliance.
    // Raw studentId stays in PostgreSQL (encrypted at rest); MongoDB gets a hash.
    await this.mongo.collection('session_responses').insertOne({
      sessionId: params.sessionId,
      studentIdHash: hashStudentId(params.studentId),
      skillId: params.skillId,
      questionId: params.questionId,
      answer: params.answer,
      isCorrect: params.isCorrect,
      timeToAnswerMs: params.timeToAnswerMs,
      // Not used in scoring yet; recorded so a hinted answer can be told
      // apart from an unassisted one (mastery policy, item calibration).
      hintUsed: params.hintUsed,
      irtParams: params.irtParams, // Store IRT params at time of response for accurate replay
      meshScoreBefore: params.meshScoreBefore,
      meshScoreAfter: params.meshScoreAfter,
      thetaBefore: params.thetaBefore,
      thetaAfter: params.thetaAfter,
      timestamp: new Date(),
    });

    // Update session counters in PostgreSQL
    await this.pool.query(
      `UPDATE sessions SET
         questions_answered = questions_answered + 1,
         correct_count = correct_count + CASE WHEN $2 THEN 1 ELSE 0 END
       WHERE id = $1`,
      [params.sessionId, params.isCorrect]
    );
  }

  async completeSession(params: {
    sessionId: string;
    meshScoreEnd: number;
    thetaEnd: number;
  }): Promise<Session> {
    const result = await this.pool.query<Session>(
      `UPDATE sessions SET
         status = 'completed',
         completed_at = NOW(),
         mesh_score_end = $2,
         theta_end = $3
       WHERE id = $1
       RETURNING
         id, student_id as "studentId", skill_id as "skillId",
         session_type as "sessionType", status,
         assignment_id as "assignmentId",
         started_at as "startedAt", completed_at as "completedAt",
         questions_answered as "questionsAnswered",
         correct_count as "correctCount",
         mesh_score_start as "meshScoreStart",
         mesh_score_end as "meshScoreEnd",
         theta_start as "thetaStart", theta_end as "thetaEnd"`,
      [params.sessionId, params.meshScoreEnd, params.thetaEnd]
    );
    return result.rows[0]!;
  }

  /** Fetch the previous responses in a session (for adaptive engine context). */
  async getSessionResponses(sessionId: string): Promise<
    Array<{
      questionId: string;
      isCorrect: boolean;
      timeToAnswerMs: number;
      irtParams: { a: number; b: number; c: number };
    }>
  > {
    const docs = await this.mongo
      .collection('session_responses')
      .find({ sessionId }, { projection: { questionId: 1, isCorrect: 1, timeToAnswerMs: 1, irtParams: 1 } })
      .sort({ timestamp: 1 })
      .toArray();

    return docs.map((d) => ({
      questionId: d['questionId'] as string,
      isCorrect: d['isCorrect'] as boolean,
      timeToAnswerMs: d['timeToAnswerMs'] as number,
      irtParams: (d['irtParams'] as { a: number; b: number; c: number }) ?? { a: 1.0, b: 0.0, c: 0.25 },
    }));
  }
}
