/**
 * Integration test DB helpers.
 * Seeds deterministic dev credentials for teacher and student roles,
 * and cleans them up after tests.
 */
import bcrypt from 'bcryptjs';
import type { Pool } from 'pg';

export const DEV_CREDS = {
  teacher: {
    email: 'teacher.dev@cognimesh.local',
    password: 'DevTeacher123',
    displayName: 'Dev Teacher',
  },
  student: {
    email: 'student.dev@cognimesh.local',
    password: 'DevStudent123',
    displayName: 'Dev Student',
    gradeLevel: '2',
  },
} as const;

/**
 * Inserts dev teacher and student rows into the DB.
 * Wipes any existing rows for these emails first so tests are idempotent.
 */
export async function seedDevUsers(pool: Pool): Promise<void> {
  await cleanupDevUsers(pool);

  // Teacher — bcrypt 12 rounds matches production; runs once in beforeAll so the cost is acceptable
  const teacherHash = await bcrypt.hash(DEV_CREDS.teacher.password, 12);
  const { rows: [teacherUser] } = await pool.query<{ id: string }>(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, $2, 'teacher')
     RETURNING id`,
    [DEV_CREDS.teacher.email, teacherHash],
  );
  await pool.query(
    `INSERT INTO teachers (user_id, display_name) VALUES ($1, $2)`,
    [teacherUser!.id, DEV_CREDS.teacher.displayName],
  );

  // Student
  const studentHash = await bcrypt.hash(DEV_CREDS.student.password, 12);
  const { rows: [studentUser] } = await pool.query<{ id: string }>(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, $2, 'student')
     RETURNING id`,
    [DEV_CREDS.student.email, studentHash],
  );
  await pool.query(
    `INSERT INTO students (user_id, display_name, grade_level)
     VALUES ($1, $2, $3)`,
    [studentUser!.id, DEV_CREDS.student.displayName, DEV_CREDS.student.gradeLevel],
  );
}

/** Deletes dev users (CASCADE removes refresh_tokens; SET NULL removes students.user_id reference). */
export async function cleanupDevUsers(pool: Pool): Promise<void> {
  await pool.query(
    `DELETE FROM users WHERE email = ANY($1::text[])`,
    [[DEV_CREDS.teacher.email, DEV_CREDS.student.email]],
  );
}
