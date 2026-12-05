import crypto from 'node:crypto';
import type { Pool } from 'pg';
import type { Badge } from '@cognimesh/shared-types';

// xp_ledger.reference_id is typed uuid, but the (session, question) pair used
// to dedupe per-answer XP grants isn't a UUID itself (questionId is a Mongo
// ID) — hash it into a stable UUID-shaped string instead of relying on the
// caller to supply one.
function deterministicUuid(...parts: string[]): string {
  const hex = crypto.createHash('sha256').update(parts.join(':')).digest('hex').slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

interface BadgeRow {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  triggerType: string;
  triggerValue: number | null;
}

interface StudentStats {
  xpTotal: number;
  skillsMastered: number;
  sessionsCompleted: number;
  streakDays: number;
}

export const CORRECT_ANSWER_XP = 10;
export const SESSION_COMPLETION_XP_BONUS = 20;
export const MASTERY_XP_BONUS = 50;

export class GamificationService {
  constructor(private readonly pool: Pool) {}

  /**
   * Called after every answer submission.
   * Grants XP and checks if any badges were earned.
   * Returns the list of badges earned in this event (often empty).
   */
  async processSessionAnswer(params: {
    studentId: string;
    sessionId: string;
    questionId: string;
    skillId: string;
    isCorrect: boolean;
    meshScoreAfter: number;
    xpAmount: number;
  }): Promise<Badge[]> {
    if (params.xpAmount > 0) {
      await this.grantXp(
        params.studentId,
        params.xpAmount,
        'correct_answer',
        deterministicUuid(params.sessionId, params.questionId)
      );
    }

    // Check badge triggers
    return this.checkAndAwardBadges(params.studentId, params.sessionId);
  }

  async processSessionCompleted(params: {
    studentId: string;
    sessionId: string;
    skillId: string;
    meshScoreEnd: number;
    xpBonus: number;
  }): Promise<Badge[]> {
    await this.grantXp(params.studentId, params.xpBonus, 'session_completed', params.sessionId);

    if (params.meshScoreEnd >= 100) {
      await this.grantXp(params.studentId, MASTERY_XP_BONUS, 'skill_mastered', params.sessionId);
    }

    return this.checkAndAwardBadges(params.studentId, params.sessionId);
  }

  private async grantXp(
    studentId: string,
    amount: number,
    reason: string,
    referenceId: string
  ): Promise<void> {
    // xp_ledger is append-only (ON UPDATE/DELETE ... DO INSTEAD NOTHING
    // rules), and Postgres refuses INSERT ... ON CONFLICT on any table that
    // has rules defined on it — so idempotency here has to be a caught
    // unique-violation (23505) on xp_ledger_idempotency_idx, not ON CONFLICT.
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO xp_ledger (student_id, amount, reason, reference_id)
         VALUES ($1, $2, $3, $4)`,
        [studentId, amount, reason, referenceId]
      );
      await client.query(
        `UPDATE students SET xp_total = xp_total + $2 WHERE id = $1`,
        [studentId, amount]
      );
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      if ((err as { code?: string }).code === '23505') return;
      throw err;
    } finally {
      client.release();
    }
  }

  private async checkAndAwardBadges(
    studentId: string,
    triggerSessionId: string
  ): Promise<Badge[]> {
    // Get current stats
    const stats = await this.getStudentStats(studentId);

    // Get all unearned active badges
    const candidateBadges = await this.getUnearnedBadges(studentId);

    const earned: Badge[] = [];

    for (const badge of candidateBadges) {
      if (this.isBadgeEarned(badge, stats)) {
        await this.awardBadge(studentId, badge.id, triggerSessionId);
        earned.push({
          id: badge.id,
          name: badge.name,
          description: badge.description,
          iconUrl: badge.iconUrl,
          earnedAt: new Date().toISOString(),
        });
      }
    }

    return earned;
  }

  private isBadgeEarned(badge: BadgeRow, stats: StudentStats): boolean {
    const threshold = badge.triggerValue ?? 0;

    switch (badge.triggerType) {
      case 'skill_mastered':
        return stats.skillsMastered >= threshold;
      case 'sessions_completed':
        return stats.sessionsCompleted >= threshold;
      case 'streak_days':
        return stats.streakDays >= threshold;
      case 'xp_milestone':
        return stats.xpTotal >= threshold;
      default:
        return false;
    }
  }

  async getStudentStats(studentId: string): Promise<StudentStats> {
    const result = await this.pool.query<StudentStats>(
      `SELECT
         s.xp_total as "xpTotal",
         s.streak_days as "streakDays",
         (SELECT COUNT(*) FROM skill_mastery sm
          WHERE sm.student_id = s.id AND sm.mastered_at IS NOT NULL)::int as "skillsMastered",
         (SELECT COUNT(*) FROM sessions sess
          WHERE sess.student_id = s.id AND sess.status = 'completed')::int as "sessionsCompleted"
       FROM students s
       WHERE s.id = $1`,
      [studentId]
    );
    return result.rows[0] ?? { xpTotal: 0, streakDays: 0, skillsMastered: 0, sessionsCompleted: 0 };
  }

  /** Get all available badges */
  async getAllBadges(): Promise<BadgeRow[]> {
    const result = await this.pool.query<BadgeRow>(
      `SELECT id, name, description, icon_url as "iconUrl",
              trigger_type as "triggerType", trigger_value as "triggerValue"
       FROM badges WHERE is_active = true
       ORDER BY trigger_type, trigger_value`
    );
    return result.rows;
  }

  /** Get earned badges for a student */
  async getEarnedBadges(studentId: string): Promise<Badge[]> {
    const result = await this.pool.query<Badge>(
      `SELECT b.id, b.name, b.description, b.icon_url as "iconUrl",
              sb.earned_at as "earnedAt"
       FROM student_badges sb
       JOIN badges b ON b.id = sb.badge_id
       WHERE sb.student_id = $1
       ORDER BY sb.earned_at DESC`,
      [studentId]
    );
    return result.rows;
  }

  /** Get XP history for a student */
  async getXpHistory(studentId: string, limit = 50, offset = 0): Promise<{
    items: Array<{ id: string; amount: number; reason: string; referenceId: string; createdAt: string }>;
    total: number;
  }> {
    const [rows, countResult] = await Promise.all([
      this.pool.query<{ id: string; amount: number; reason: string; referenceId: string; createdAt: string }>(
        `SELECT id, amount, reason, reference_id as "referenceId", created_at as "createdAt"
         FROM xp_ledger
         WHERE student_id = $1
         ORDER BY created_at DESC
         LIMIT $2 OFFSET $3`,
        [studentId, limit, offset]
      ),
      this.pool.query<{ count: string }>(
        `SELECT COUNT(*)::text as count FROM xp_ledger WHERE student_id = $1`,
        [studentId]
      ),
    ]);
    return { items: rows.rows, total: parseInt(countResult.rows[0]?.count ?? '0', 10) };
  }

  /** Get student stats summary */
  async getStats(studentId: string): Promise<StudentStats> {
    return this.getStudentStats(studentId);
  }

  /**
   * Top students by XP among the requester's classmates: students in active
   * classrooms that have the leaderboard turned on and that the requester
   * teaches or is enrolled in. Anyone else, demo accounts included, gets an
   * empty list. It used to rank every student in every school, by name.
   */
  async getLeaderboard(
    userId: string,
    limit = 20
  ): Promise<Array<{ studentId: string; displayName: string; xpTotal: number; skillsMastered: number }>> {
    const result = await this.pool.query<{ studentId: string; displayName: string; xpTotal: number; skillsMastered: number }>(
      `WITH visible_classrooms AS (
         SELECT c.id FROM classrooms c
         WHERE c.is_active
           AND c.settings->>'leaderboardEnabled' = 'true'
           AND (
             EXISTS (SELECT 1 FROM teachers t WHERE t.id = c.teacher_id AND t.user_id = $1)
             OR EXISTS (
               SELECT 1 FROM class_enrollments ce
               JOIN students me ON me.id = ce.student_id
               WHERE ce.classroom_id = c.id AND ce.removed_at IS NULL AND me.user_id = $1
             )
           )
       )
       SELECT s.id as "studentId", s.display_name as "displayName", s.xp_total as "xpTotal",
              (SELECT COUNT(*)::int FROM skill_mastery sm WHERE sm.student_id = s.id AND sm.mastered_at IS NOT NULL) as "skillsMastered"
       FROM students s
       WHERE EXISTS (
         SELECT 1 FROM class_enrollments ce
         WHERE ce.student_id = s.id
           AND ce.removed_at IS NULL
           AND ce.classroom_id IN (SELECT id FROM visible_classrooms)
       )
       ORDER BY s.xp_total DESC, s.id
       LIMIT $2`,
      [userId, limit]
    );
    return result.rows;
  }

  private async getUnearnedBadges(studentId: string): Promise<BadgeRow[]> {
    const result = await this.pool.query<BadgeRow>(
      `SELECT b.id, b.name, b.description,
              b.icon_url as "iconUrl",
              b.trigger_type as "triggerType",
              b.trigger_value as "triggerValue"
       FROM badges b
       WHERE b.is_active = true
         AND NOT EXISTS (
           SELECT 1 FROM student_badges sb
           WHERE sb.student_id = $1 AND sb.badge_id = b.id
         )`,
      [studentId]
    );
    return result.rows;
  }

  private async awardBadge(
    studentId: string,
    badgeId: string,
    triggerSessionId: string
  ): Promise<void> {
    await this.pool.query(
      `INSERT INTO student_badges (student_id, badge_id, trigger_session_id)
       VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [studentId, badgeId, triggerSessionId]
    );
  }
}
