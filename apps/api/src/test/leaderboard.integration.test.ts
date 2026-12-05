/**
 * Leaderboard scoping against the real Postgres schema. Each test builds its
 * own users, classrooms and enrollments inside a transaction that is rolled
 * back, so nothing is left behind.
 * Prerequisites: docker compose up -d postgres
 * Run: npm run test:int
 */
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';

import { GamificationService } from '../modules/gamification/gamification.service.js';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
let client: pg.PoolClient;
let service: GamificationService;

beforeEach(async () => {
  client = await pool.connect();
  await client.query('BEGIN');
  service = new GamificationService(client as unknown as pg.Pool);
});

afterEach(async () => {
  await client.query('ROLLBACK');
  client.release();
});

afterAll(() => pool.end());

async function newUser(role: 'student' | 'teacher'): Promise<string> {
  const r = await client.query<{ id: string }>('INSERT INTO users (email, role) VALUES ($1, $2) RETURNING id', [
    `leaderboard-${randomUUID()}@test.local`,
    role,
  ]);
  return r.rows[0]!.id;
}

async function newTeacher() {
  const userId = await newUser('teacher');
  const r = await client.query<{ id: string }>(
    "INSERT INTO teachers (user_id, display_name) VALUES ($1, 'Teacher') RETURNING id",
    [userId]
  );
  return { userId, teacherId: r.rows[0]!.id };
}

async function newStudent(displayName: string, xp: number) {
  const userId = await newUser('student');
  const r = await client.query<{ id: string }>(
    "INSERT INTO students (user_id, display_name, grade_level, xp_total) VALUES ($1, $2, '2', $3) RETURNING id",
    [userId, displayName, xp]
  );
  return { userId, studentId: r.rows[0]!.id };
}

async function newClassroom(teacherId: string, opts: { leaderboardEnabled: boolean; isActive?: boolean }) {
  const r = await client.query<{ id: string }>(
    `INSERT INTO classrooms (teacher_id, name, grade_level, join_code, is_active, settings)
     VALUES ($1, 'Class', '2', $2, $3, $4) RETURNING id`,
    [
      teacherId,
      randomUUID().slice(0, 8),
      opts.isActive ?? true,
      JSON.stringify({ leaderboardEnabled: opts.leaderboardEnabled, rewardsEnabled: true }),
    ]
  );
  return r.rows[0]!.id;
}

async function enroll(classroomId: string, studentId: string, removed = false) {
  await client.query(
    `INSERT INTO class_enrollments (classroom_id, student_id, removed_at) VALUES ($1, $2, ${removed ? 'NOW()' : 'NULL'})`,
    [classroomId, studentId]
  );
}

const names = (rows: Array<{ displayName: string }>) => rows.map((r) => r.displayName);

describe('GamificationService.getLeaderboard scoping', () => {
  it('ranks a student\'s classmates by XP and leaves out other classes', async () => {
    const { teacherId } = await newTeacher();
    const mine = await newClassroom(teacherId, { leaderboardEnabled: true });
    const other = await newClassroom(teacherId, { leaderboardEnabled: true });
    const me = await newStudent('Me', 50);
    const classmate = await newStudent('Classmate', 80);
    const stranger = await newStudent('Stranger', 999);
    await enroll(mine, me.studentId);
    await enroll(mine, classmate.studentId);
    await enroll(other, stranger.studentId);

    expect(names(await service.getLeaderboard(me.userId))).toEqual(['Classmate', 'Me']);
  });

  it('shows nothing for a class whose teacher hasn\'t turned the leaderboard on', async () => {
    const { teacherId } = await newTeacher();
    const classroom = await newClassroom(teacherId, { leaderboardEnabled: false });
    const me = await newStudent('Me', 50);
    await enroll(classroom, me.studentId);
    await enroll(classroom, (await newStudent('Classmate', 80)).studentId);

    expect(await service.getLeaderboard(me.userId)).toEqual([]);
  });

  it('gives an unenrolled account, like a demo student, an empty list', async () => {
    const { teacherId } = await newTeacher();
    const classroom = await newClassroom(teacherId, { leaderboardEnabled: true });
    await enroll(classroom, (await newStudent('Enrolled', 80)).studentId);
    const demo = await newStudent('Explorer1234', 0);

    expect(await service.getLeaderboard(demo.userId)).toEqual([]);
  });

  it('drops removed students both as viewers and as entries', async () => {
    const { teacherId } = await newTeacher();
    const classroom = await newClassroom(teacherId, { leaderboardEnabled: true });
    const stays = await newStudent('Stays', 10);
    const removed = await newStudent('Removed', 90);
    await enroll(classroom, stays.studentId);
    await enroll(classroom, removed.studentId, true);

    expect(names(await service.getLeaderboard(stays.userId))).toEqual(['Stays']);
    expect(await service.getLeaderboard(removed.userId)).toEqual([]);
  });

  it('shows a teacher their own class only, and nothing from an archived one', async () => {
    const teacher = await newTeacher();
    const otherTeacher = await newTeacher();
    const own = await newClassroom(teacher.teacherId, { leaderboardEnabled: true });
    const archived = await newClassroom(teacher.teacherId, { leaderboardEnabled: true, isActive: false });
    const notMine = await newClassroom(otherTeacher.teacherId, { leaderboardEnabled: true });
    await enroll(own, (await newStudent('Own', 10)).studentId);
    await enroll(archived, (await newStudent('Archived', 20)).studentId);
    await enroll(notMine, (await newStudent('NotMine', 30)).studentId);

    expect(names(await service.getLeaderboard(teacher.userId))).toEqual(['Own']);
  });
});
