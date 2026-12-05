import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Pool } from 'pg';

import { GamificationService } from './gamification.service.js';

interface BadgeRow {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  triggerType: string;
  triggerValue: number | null;
}

function makePool(opts: {
  stats: { xpTotal: number; streakDays: number; skillsMastered: number; sessionsCompleted: number };
  unearnedBadges: BadgeRow[];
}) {
  const query = vi.fn((sql: string) => {
    if (sql.includes('FROM students s')) {
      return Promise.resolve({ rows: [opts.stats] });
    }
    if (sql.includes('NOT EXISTS')) {
      return Promise.resolve({ rows: opts.unearnedBadges });
    }
    // xp_ledger insert / badge award / BEGIN / COMMIT — no return value needed.
    return Promise.resolve({ rows: [] });
  });
  // grantXp runs its insert + update through a checked-out client, not the
  // pool directly — share the same spy so existing `pool.query` assertions
  // still observe those calls.
  const connect = vi.fn(() => Promise.resolve({ query, release: vi.fn() }));
  return { query, connect } as unknown as Pool;
}

describe('GamificationService', () => {
  let pool: ReturnType<typeof makePool>;

  beforeEach(() => {
    pool = makePool({
      stats: { xpTotal: 0, streakDays: 0, skillsMastered: 0, sessionsCompleted: 0 },
      unearnedBadges: [],
    });
  });

  it('grants XP on a correct answer', async () => {
    const service = new GamificationService(pool);

    await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 42,
      xpAmount: 10,
    });

    expect(pool.query).toHaveBeenCalledWith('BEGIN');
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO xp_ledger'),
      ['s1', 10, 'correct_answer', expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)]
    );
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE students SET xp_total = xp_total + $2 WHERE id = $1'),
      ['s1', 10]
    );
    expect(pool.query).toHaveBeenCalledWith('COMMIT');
    expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('NOT EXISTS'), ['s1']);
  });

  it('joins the reference-id parts with a separator, so different (session, question) pairs never collide by concatenation', async () => {
    const service = new GamificationService(pool);

    await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'ab',
      questionId: 'c',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 10,
      xpAmount: 10,
    });
    await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'a',
      questionId: 'bc',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 10,
      xpAmount: 10,
    });

    const insertCalls = (pool.query as unknown as { mock: { calls: unknown[][] } }).mock.calls.filter(
      (call) => typeof call[0] === 'string' && call[0].includes('INSERT INTO xp_ledger')
    );
    const firstReferenceId = (insertCalls[0]![1] as unknown[])[3];
    const secondReferenceId = (insertCalls[1]![1] as unknown[])[3];
    expect(firstReferenceId).not.toEqual(secondReferenceId);
  });

  it('derives a distinct reference_id per question so multiple correct answers in one session each grant XP', async () => {
    const service = new GamificationService(pool);

    await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 42,
      xpAmount: 10,
    });
    await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q2',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 55,
      xpAmount: 10,
    });

    const insertCalls = (pool.query as unknown as { mock: { calls: unknown[][] } }).mock.calls.filter(
      (call) => typeof call[0] === 'string' && call[0].includes('INSERT INTO xp_ledger')
    );
    expect(insertCalls).toHaveLength(2);
    const firstReferenceId = (insertCalls[0]![1] as unknown[])[3];
    const secondReferenceId = (insertCalls[1]![1] as unknown[])[3];
    expect(firstReferenceId).not.toEqual(secondReferenceId);
  });

  it('does not touch xp_ledger when xpAmount is zero', async () => {
    const service = new GamificationService(pool);

    await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: false,
      meshScoreAfter: 42,
      xpAmount: 0,
    });

    expect(pool.query).not.toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO xp_ledger'),
      expect.anything()
    );
  });

  it('awards a badge whose threshold is already met', async () => {
    pool = makePool({
      stats: { xpTotal: 500, streakDays: 0, skillsMastered: 3, sessionsCompleted: 0 },
      unearnedBadges: [
        {
          id: 'b1',
          name: 'Skill Master',
          description: '3 skills mastered',
          iconUrl: '/icon.png',
          triggerType: 'skill_mastered',
          triggerValue: 3,
        },
      ],
    });
    const service = new GamificationService(pool);

    const earned = await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 100,
      xpAmount: 10,
    });

    expect(earned).toHaveLength(1);
    expect(earned[0]).toMatchObject({ id: 'b1', name: 'Skill Master' });
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO student_badges'),
      ['s1', 'b1', 'sess1']
    );
  });

  it('does not award a badge whose threshold is not yet met', async () => {
    pool = makePool({
      stats: { xpTotal: 0, streakDays: 0, skillsMastered: 1, sessionsCompleted: 0 },
      unearnedBadges: [
        {
          id: 'b1',
          name: 'Skill Master',
          description: '3 skills mastered',
          iconUrl: '/icon.png',
          triggerType: 'skill_mastered',
          triggerValue: 3,
        },
      ],
    });
    const service = new GamificationService(pool);

    const earned = await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 30,
      xpAmount: 10,
    });

    expect(earned).toHaveLength(0);
  });

  it('ignores badges with an unknown trigger type instead of awarding them', async () => {
    pool = makePool({
      stats: { xpTotal: 999_999, streakDays: 999, skillsMastered: 999, sessionsCompleted: 999 },
      unearnedBadges: [
        {
          id: 'b1',
          name: 'Mystery Badge',
          description: 'unknown trigger',
          iconUrl: '/icon.png',
          triggerType: 'something_new',
          triggerValue: 1,
        },
      ],
    });
    const service = new GamificationService(pool);

    const earned = await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 100,
      xpAmount: 10,
    });

    expect(earned).toHaveLength(0);
  });

  it('grants a bonus XP award when a skill reaches full mastery on session completion', async () => {
    const service = new GamificationService(pool);

    await service.processSessionCompleted({
      studentId: 's1',
      sessionId: 'sess1',
      skillId: 'skill1',
      meshScoreEnd: 100,
      xpBonus: 20,
    });

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO xp_ledger'),
      ['s1', 20, 'session_completed', 'sess1']
    );
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO xp_ledger'),
      ['s1', 50, 'skill_mastered', 'sess1']
    );
  });

  it('does not grant the mastery bonus when the skill is not fully mastered', async () => {
    const service = new GamificationService(pool);

    await service.processSessionCompleted({
      studentId: 's1',
      sessionId: 'sess1',
      skillId: 'skill1',
      meshScoreEnd: 99,
      xpBonus: 20,
    });

    expect(pool.query).not.toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO xp_ledger'),
      ['s1', 50, 'skill_mastered', 'sess1']
    );
  });

  it('grants the mastery bonus at exactly 100, not just above it', async () => {
    // meshScoreEnd >= 100 vs > 100 -- 99 (tested above) and 100 must land
    // on opposite sides of the boundary.
    const service = new GamificationService(pool);

    await service.processSessionCompleted({
      studentId: 's1',
      sessionId: 'sess1',
      skillId: 'skill1',
      meshScoreEnd: 100,
      xpBonus: 20,
    });

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO xp_ledger'),
      ['s1', 50, 'skill_mastered', 'sess1']
    );
  });

  it('does not award a badge one short of its threshold (boundary)', async () => {
    pool = makePool({
      stats: { xpTotal: 0, streakDays: 0, skillsMastered: 2, sessionsCompleted: 0 },
      unearnedBadges: [
        {
          id: 'b1',
          name: 'Skill Master',
          description: '3 skills mastered',
          iconUrl: '/icon.png',
          triggerType: 'skill_mastered',
          triggerValue: 3,
        },
      ],
    });
    const service = new GamificationService(pool);

    const earned = await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 30,
      xpAmount: 10,
    });

    expect(earned).toHaveLength(0);
  });

  it('awards sessions_completed, streak_days, and xp_milestone badges, and skips unmet ones in the same batch', async () => {
    pool = makePool({
      stats: { xpTotal: 500, streakDays: 7, skillsMastered: 0, sessionsCompleted: 10 },
      unearnedBadges: [
        {
          id: 'sessions-badge',
          name: '10 Sessions',
          description: '',
          iconUrl: '/icon.png',
          triggerType: 'sessions_completed',
          triggerValue: 10,
        },
        {
          id: 'streak-badge',
          name: '7 Day Streak',
          description: '',
          iconUrl: '/icon.png',
          triggerType: 'streak_days',
          triggerValue: 7,
        },
        {
          id: 'xp-badge',
          name: '500 XP',
          description: '',
          iconUrl: '/icon.png',
          triggerType: 'xp_milestone',
          triggerValue: 500,
        },
        {
          id: 'unmet-badge',
          name: 'Not yet',
          description: '',
          iconUrl: '/icon.png',
          triggerType: 'xp_milestone',
          triggerValue: 501,
        },
      ],
    });
    const service = new GamificationService(pool);

    const earned = await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 50,
      xpAmount: 10,
    });

    expect(earned.map((b) => b.id).sort()).toEqual(['sessions-badge', 'streak-badge', 'xp-badge']);
  });

  it('does not award a sessions_completed badge one short of its threshold', async () => {
    pool = makePool({
      stats: { xpTotal: 0, streakDays: 0, skillsMastered: 0, sessionsCompleted: 9 },
      unearnedBadges: [
        {
          id: 'sessions-badge',
          name: '10 Sessions',
          description: '',
          iconUrl: '/icon.png',
          triggerType: 'sessions_completed',
          triggerValue: 10,
        },
      ],
    });
    const service = new GamificationService(pool);

    const earned = await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 10,
      xpAmount: 10,
    });

    expect(earned).toHaveLength(0);
  });

  it('awards a streak_days badge purely on streak, independent of a low xpTotal (guards against fallthrough to the xp_milestone case)', async () => {
    pool = makePool({
      stats: { xpTotal: 0, streakDays: 7, skillsMastered: 0, sessionsCompleted: 0 },
      unearnedBadges: [
        {
          id: 'streak-badge',
          name: '7 Day Streak',
          description: '',
          iconUrl: '/icon.png',
          triggerType: 'streak_days',
          triggerValue: 7,
        },
      ],
    });
    const service = new GamificationService(pool);

    const earned = await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 10,
      xpAmount: 10,
    });

    expect(earned).toHaveLength(1);
  });

  it('does not award a streak_days badge one short of its threshold', async () => {
    pool = makePool({
      stats: { xpTotal: 0, streakDays: 6, skillsMastered: 0, sessionsCompleted: 0 },
      unearnedBadges: [
        {
          id: 'streak-badge',
          name: '7 Day Streak',
          description: '',
          iconUrl: '/icon.png',
          triggerType: 'streak_days',
          triggerValue: 7,
        },
      ],
    });
    const service = new GamificationService(pool);

    const earned = await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 10,
      xpAmount: 10,
    });

    expect(earned).toHaveLength(0);
  });

  it('treats a null triggerValue as a threshold of 0 (always earned once unearned)', async () => {
    pool = makePool({
      stats: { xpTotal: 0, streakDays: 0, skillsMastered: 0, sessionsCompleted: 0 },
      unearnedBadges: [
        {
          id: 'welcome-badge',
          name: 'Welcome',
          description: '',
          iconUrl: '/icon.png',
          triggerType: 'sessions_completed',
          triggerValue: null,
        },
      ],
    });
    const service = new GamificationService(pool);

    const earned = await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 10,
      xpAmount: 10,
    });

    expect(earned).toHaveLength(1);
    expect(earned[0]).toMatchObject({ id: 'welcome-badge' });
  });
});

describe('GamificationService.grantXp idempotency', () => {
  it('swallows a unique-violation (23505) and does not throw', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce(undefined) // BEGIN
      .mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: '23505' })) // INSERT
      .mockResolvedValueOnce(undefined); // ROLLBACK
    const release = vi.fn();
    const connect = vi.fn().mockResolvedValue({ query, release });
    const badgesQuery = vi.fn().mockResolvedValue({ rows: [] });
    const pool = { connect, query: badgesQuery } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(
      service.processSessionAnswer({
        studentId: 's1',
        sessionId: 'sess1',
        questionId: 'q1',
        skillId: 'skill1',
        isCorrect: true,
        meshScoreAfter: 10,
        xpAmount: 10,
      })
    ).resolves.toEqual([]);
    expect(query).toHaveBeenCalledWith('ROLLBACK');
    expect(release).toHaveBeenCalled();
  });

  it('rolls back and rethrows any other error', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce(undefined) // BEGIN
      .mockRejectedValueOnce(new Error('connection lost')) // INSERT
      .mockResolvedValueOnce(undefined); // ROLLBACK
    const release = vi.fn();
    const connect = vi.fn().mockResolvedValue({ query, release });
    const pool = { connect } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(
      service.processSessionCompleted({
        studentId: 's1',
        sessionId: 'sess1',
        skillId: 'skill1',
        meshScoreEnd: 50,
        xpBonus: 20,
      })
    ).rejects.toThrow('connection lost');
    expect(query).toHaveBeenCalledWith('ROLLBACK');
    expect(release).toHaveBeenCalled();
  });

  it('commits and releases on success', async () => {
    const query = vi.fn().mockResolvedValue(undefined);
    const release = vi.fn();
    const connect = vi.fn().mockResolvedValue({ query, release });
    const badgesQuery = vi.fn().mockResolvedValue({ rows: [] });
    const pool = { connect, query: badgesQuery } as unknown as Pool;
    const service = new GamificationService(pool);

    await service.processSessionAnswer({
      studentId: 's1',
      sessionId: 'sess1',
      questionId: 'q1',
      skillId: 'skill1',
      isCorrect: true,
      meshScoreAfter: 10,
      xpAmount: 10,
    });

    expect(query).toHaveBeenCalledWith('COMMIT');
    expect(query).not.toHaveBeenCalledWith('ROLLBACK');
    expect(release).toHaveBeenCalled();
  });
});

describe('GamificationService — read methods', () => {
  it('getStudentStats returns the query row', async () => {
    const stats = { xpTotal: 100, streakDays: 2, skillsMastered: 1, sessionsCompleted: 3 };
    const query = vi.fn().mockResolvedValue({ rows: [stats] });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(service.getStudentStats('s1')).resolves.toEqual(stats);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('FROM students s'), ['s1']);
  });

  it('getStudentStats falls back to zeros when the student has no row', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(service.getStudentStats('missing')).resolves.toEqual({
      xpTotal: 0,
      streakDays: 0,
      skillsMastered: 0,
      sessionsCompleted: 0,
    });
  });

  it('getStats delegates to getStudentStats', async () => {
    const stats = { xpTotal: 5, streakDays: 0, skillsMastered: 0, sessionsCompleted: 0 };
    const query = vi.fn().mockResolvedValue({ rows: [stats] });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(service.getStats('s1')).resolves.toEqual(stats);
  });

  it('getAllBadges returns active badges from the query', async () => {
    const badges = [{ id: 'b1', name: 'Badge', description: '', iconUrl: '', triggerType: 'xp_milestone', triggerValue: 10 }];
    const query = vi.fn().mockResolvedValue({ rows: badges });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(service.getAllBadges()).resolves.toEqual(badges);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('FROM badges WHERE is_active = true'));
  });

  it('getEarnedBadges returns badges earned by the student', async () => {
    const earned = [{ id: 'b1', name: 'Badge', description: '', iconUrl: '', earnedAt: '2026-01-01' }];
    const query = vi.fn().mockResolvedValue({ rows: earned });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(service.getEarnedBadges('s1')).resolves.toEqual(earned);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('student_badges'), ['s1']);
  });

  it('getXpHistory returns items with the parsed total count and honors limit/offset', async () => {
    const items = [{ id: 'x1', amount: 10, reason: 'correct_answer', referenceId: 'r1', createdAt: '2026-01-01' }];
    const query = vi.fn((sql: string) => {
      if (sql.includes('COUNT(*)::text')) return Promise.resolve({ rows: [{ count: '42' }] });
      return Promise.resolve({ rows: items });
    });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(service.getXpHistory('s1', 5, 15)).resolves.toEqual({ items, total: 42 });
    expect(query).toHaveBeenCalledWith(expect.stringContaining('LIMIT $2 OFFSET $3'), ['s1', 5, 15]);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('COUNT(*)::text'), ['s1']);
  });

  it('getXpHistory defaults limit to 50 and offset to 0', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await service.getXpHistory('s1');

    expect(query).toHaveBeenCalledWith(expect.stringContaining('LIMIT $2 OFFSET $3'), ['s1', 50, 0]);
  });

  it('getXpHistory falls back to 0 total when the count row is missing', async () => {
    const query = vi.fn((sql: string) => {
      if (sql.includes('COUNT(*)::text')) return Promise.resolve({ rows: [] });
      return Promise.resolve({ rows: [] });
    });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(service.getXpHistory('s1')).resolves.toEqual({ items: [], total: 0 });
  });

  // The scoping itself is SQL, covered against real Postgres by
  // src/test/leaderboard.integration.test.ts; these pin what a mock can see.
  it('getLeaderboard ranks within the requester\'s leaderboard-enabled classrooms and honors the limit', async () => {
    const rows = [{ studentId: 's1', displayName: 'A', xpTotal: 100, skillsMastered: 2 }];
    const query = vi.fn().mockResolvedValue({ rows });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await expect(service.getLeaderboard('user-1', 5)).resolves.toEqual(rows);
    const [sql, params] = query.mock.calls[0] as [string, unknown[]];
    expect(params).toEqual(['user-1', 5]);
    expect(sql).toContain("c.settings->>'leaderboardEnabled' = 'true'");
    expect(sql).toContain('ce.removed_at IS NULL');
    expect(sql).toContain('ORDER BY s.xp_total DESC');
  });

  it('getLeaderboard defaults the limit to 20', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    const pool = { query } as unknown as Pool;
    const service = new GamificationService(pool);

    await service.getLeaderboard('user-1');

    expect(query).toHaveBeenCalledWith(expect.any(String), ['user-1', 20]);
  });
});
