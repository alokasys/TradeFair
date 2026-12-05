/**
 * Who may reset a student's login, and what a reset changes, against the
 * real Postgres schema. Each test runs in a rolled-back transaction, so
 * nothing is left behind.
 * Prerequisites: docker compose up -d postgres, migrations through V17
 * Run: npm run test:int
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';

import { AuthRepository } from '../modules/auth/auth.repository.js';
import { ClassroomRepository } from '../modules/classroom/classroom.repository.js';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
let client: pg.PoolClient;
let classrooms: ClassroomRepository;
let auth: AuthRepository;

beforeEach(async () => {
  client = await pool.connect();
  await client.query('BEGIN');
  classrooms = new ClassroomRepository(client as unknown as pg.Pool);
  auth = new AuthRepository(client as unknown as pg.Pool);
});

afterEach(async () => {
  await client.query('ROLLBACK');
  client.release();
});

afterAll(() => pool.end());

async function newUser(email: string, role: 'student' | 'teacher' | 'parent'): Promise<string> {
  const r = await client.query<{ id: string }>(
    "INSERT INTO users (email, role, password_hash) VALUES ($1, $2, 'old-hash') RETURNING id",
    [email, role]
  );
  return r.rows[0]!.id;
}

async function newTeacher(): Promise<string> {
  const userId = await newUser(`teacher-${randomUUID()}@test.local`, 'teacher');
  const r = await client.query<{ id: string }>(
    "INSERT INTO teachers (user_id, display_name) VALUES ($1, 'Teacher') RETURNING id",
    [userId]
  );
  return r.rows[0]!.id;
}

async function newClassroom(teacherId: string): Promise<string> {
  const r = await client.query<{ id: string }>(
    "INSERT INTO classrooms (teacher_id, name, grade_level, join_code) VALUES ($1, 'Class', '3', $2) RETURNING id",
    [teacherId, randomUUID().slice(0, 8)]
  );
  return r.rows[0]!.id;
}

const roster = () => `roster-${randomUUID().slice(0, 16)}@cognimesh.local`;

async function newStudent(
  displayName: string,
  opts: { email?: string; createdBy?: string; parent?: boolean; deleted?: boolean } = {}
) {
  const userId = await newUser(opts.email ?? roster(), 'student');
  let parentId: string | null = null;
  if (opts.parent) {
    const parentUser = await newUser(`parent-${randomUUID()}@test.local`, 'parent');
    const p = await client.query<{ id: string }>(
      "INSERT INTO parents (user_id, coppa_consent_date, coppa_consent_ip) VALUES ($1, NOW(), '127.0.0.1') RETURNING id",
      [parentUser]
    );
    parentId = p.rows[0]!.id;
  }
  if (opts.deleted) await client.query('UPDATE users SET deleted_at = NOW() WHERE id = $1', [userId]);
  const r = await client.query<{ id: string }>(
    `INSERT INTO students (user_id, display_name, grade_level, parent_id, provisioned_by_teacher_id)
     VALUES ($1, $2, '3', $3, $4) RETURNING id`,
    [userId, displayName, parentId, opts.createdBy ?? null]
  );
  return { userId, studentId: r.rows[0]!.id };
}

async function enroll(classroomId: string, studentId: string, enrolledAt = 'NOW()') {
  await client.query(
    `INSERT INTO class_enrollments (classroom_id, student_id, enrolled_at) VALUES ($1, $2, ${enrolledAt})`,
    [classroomId, studentId]
  );
}

const flags = async (classroomId: string) =>
  Object.fromEntries((await classrooms.getClassroomStudents(classroomId)).map((s) => [s.displayName, s.canManageLogin]));

describe('only the teacher who made a login can manage it', () => {
  it("a student who joins another teacher's class stays manageable only by the teacher who made the login", async () => {
    const teacherA = await newTeacher();
    const teacherB = await newTeacher();
    const classA = await newClassroom(teacherA);
    const classB = await newClassroom(teacherB);
    const ava = await newStudent('Ava', { createdBy: teacherA });
    await enroll(classA, ava.studentId);
    await enroll(classB, ava.studentId);

    expect(await flags(classA)).toEqual({ Ava: true });
    expect(await flags(classB)).toEqual({ Ava: false });
    expect(await classrooms.findLoginCreatedBy(ava.studentId, teacherA)).toMatchObject({ userId: ava.userId, displayName: 'Ava' });
    expect(await classrooms.findLoginCreatedBy(ava.studentId, teacherB)).toBeNull();
  });

  it('parent-made, unattributed and deleted logins are manageable by no teacher', async () => {
    const teacher = await newTeacher();
    const classroomId = await newClassroom(teacher);
    const ben = await newStudent('Ben', { parent: true });
    const cal = await newStudent('Cal', { email: `demo-${randomUUID()}@cognimesh.local` });
    const dee = await newStudent('Dee', { createdBy: teacher, deleted: true });
    const noLogin = await client.query<{ id: string }>(
      "INSERT INTO students (display_name, grade_level, provisioned_by_teacher_id) VALUES ('Eve', '3', $1) RETURNING id",
      [teacher]
    );
    for (const id of [ben.studentId, cal.studentId, dee.studentId, noLogin.rows[0]!.id]) await enroll(classroomId, id);

    expect(await flags(classroomId)).toEqual({ Ben: false, Cal: false, Dee: false, Eve: false });
    for (const s of [ben, cal, dee]) expect(await classrooms.findLoginCreatedBy(s.studentId, teacher)).toBeNull();
  });
});

describe('class login', () => {
  it("another teacher's class code doesn't list or sign in a student whose login that teacher didn't make", async () => {
    const teacherA = await newTeacher();
    const teacherB = await newTeacher();
    const classA = await newClassroom(teacherA);
    const classB = await newClassroom(teacherB);
    const ava = await newStudent('Ava', { createdBy: teacherA });
    await client.query("UPDATE students SET picture_password_hash = 'hash' WHERE id = $1", [ava.studentId]);
    await enroll(classA, ava.studentId);
    await enroll(classB, ava.studentId);
    const codeA = randomUUID().slice(0, 6);
    const codeB = randomUUID().slice(0, 6);
    await client.query('UPDATE classrooms SET login_code = $2 WHERE id = $1', [classA, codeA]);
    await client.query('UPDATE classrooms SET login_code = $2 WHERE id = $1', [classB, codeB]);

    expect((await auth.findClassLoginRoster(codeA))?.students.map((s) => s.displayName)).toEqual(['Ava']);
    expect((await auth.findClassLoginRoster(codeB))?.students).toEqual([]);
    expect(await auth.findClassLoginStudent(codeA, ava.studentId)).toMatchObject({ userId: ava.userId });
    expect(await auth.findClassLoginStudent(codeB, ava.studentId)).toBeNull();
  });
});

describe('V17 backfill', () => {
  // The migration's UPDATE, limited to this test's rows: the dev database is
  // shared with e2e, and an unscoped run would lock every student row.
  const migration = readFileSync(
    new URL('../../../../infra/postgres/migrations/V17__students_provisioned_by_teacher.sql', import.meta.url),
    'utf8'
  );
  const backfillOnly = (ids: string[]) =>
    client.query(`${migration.slice(migration.indexOf('UPDATE students s')).trim().replace(/;$/, '')} AND s.id = ANY($1)`, [ids]);

  it("credits each teacher-created login to its first class's teacher, and leaves other logins alone", async () => {
    const teacherA = await newTeacher();
    const teacherB = await newTeacher();
    const classA = await newClassroom(teacherA);
    const classB = await newClassroom(teacherB);
    const ava = await newStudent('Ava');
    // A parent linked a teacher-made login later: still that teacher's.
    const ben = await newStudent('Ben', { parent: true });
    const cal = await newStudent('Cal', { email: `demo-${randomUUID()}@cognimesh.local` });
    const dan = await newStudent('Dan', { createdBy: teacherB });
    await enroll(classA, ava.studentId, "NOW() - INTERVAL '2 days'");
    await enroll(classB, ava.studentId, "NOW() - INTERVAL '1 day'");
    await enroll(classA, ben.studentId);
    await enroll(classB, cal.studentId);
    await enroll(classA, dan.studentId, "NOW() - INTERVAL '3 days'");

    const ids = [ava.studentId, ben.studentId, cal.studentId, dan.studentId];
    await backfillOnly(ids);
    await backfillOnly(ids);

    const r = await client.query<{ id: string; by: string | null }>(
      'SELECT id, provisioned_by_teacher_id AS by FROM students WHERE id = ANY($1)',
      [ids]
    );
    expect(Object.fromEntries(r.rows.map((row) => [row.id, row.by]))).toEqual({
      [ava.studentId]: teacherA,
      [ben.studentId]: teacherA,
      [cal.studentId]: null,
      [dan.studentId]: teacherB,
    });
  });
});

describe('AuthRepository.replacePasswordHash', () => {
  it("sets the new hash and revokes only that user's live refresh tokens", async () => {
    const kid = await newStudent('Ava');
    const other = await newStudent('Ben');
    for (const userId of [kid.userId, kid.userId, other.userId]) {
      await client.query(
        "INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '7 days')",
        [userId, randomUUID()]
      );
    }

    await auth.replacePasswordHash(kid.userId, 'new-hash');

    const hashes = await client.query<{ id: string; password_hash: string }>(
      'SELECT id, password_hash FROM users WHERE id = ANY($1)',
      [[kid.userId, other.userId]]
    );
    expect(Object.fromEntries(hashes.rows.map((r) => [r.id, r.password_hash]))).toEqual({
      [kid.userId]: 'new-hash',
      [other.userId]: 'old-hash',
    });
    const live = await client.query<{ user_id: string }>(
      'SELECT user_id FROM refresh_tokens WHERE user_id = ANY($1) AND revoked_at IS NULL',
      [[kid.userId, other.userId]]
    );
    expect(live.rows.map((r) => r.user_id)).toEqual([other.userId]);
  });
});
