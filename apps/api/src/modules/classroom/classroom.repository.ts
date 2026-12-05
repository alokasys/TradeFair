/**
 * Classroom repository — all database operations for the classroom module.
 * Zero business logic here. Pure data access.
 */
import type { Pool } from 'pg';
import { nanoid } from 'nanoid';
import { loginCreatedBy } from '../auth/auth.repository.js';

export interface ClassroomRow {
  id: string;
  teacherId: string;
  schoolId: string | null;
  name: string;
  gradeLevel: string;
  joinCode: string;
  isActive: boolean;
  // Only in teacher-scoped queries (create, list by teacher). Join-by-code
  // and get-by-id rows reach students, who must not see it: it lists the class.
  loginCode?: string | null;
  settings: Record<string, unknown>;
  createdAt: Date;
}

export interface EnrolledStudentRow {
  studentId: string;
  displayName: string;
  xpTotal: number;
  enrolledAt: Date;
  hasPicturePassword: boolean;
  /** This class's teacher made the login, so may reset it (see loginCreatedBy). */
  canManageLogin: boolean;
}

export interface StudentProgressRow {
  studentId: string;
  displayName: string;
  xpTotal: number;
  skillsPracticed: number;
  skillsMastered: number;
  totalAttempts: number;
  totalCorrect: number;
  lastActiveAt: Date | null;
}

export interface AssignmentRow {
  id: string;
  teacherId: string;
  classroomId: string;
  name: string;
  skillIds: string[];
  dueDate: Date | null;
  createdAt: Date;
}

export class ClassroomRepository {
  constructor(private readonly pool: Pool) {}

  /** Look up the teacher table ID from the user (JWT sub) ID. */
  async findTeacherIdByUserId(userId: string): Promise<string | null> {
    const result = await this.pool.query<{ id: string }>(
      `SELECT id FROM teachers WHERE user_id = $1`,
      [userId]
    );
    return result.rows[0]?.id ?? null;
  }

  /** Look up the student table ID from the user (JWT sub) ID. */
  async findStudentIdByUserId(userId: string): Promise<string | null> {
    const result = await this.pool.query<{ id: string }>(
      `SELECT id FROM students WHERE user_id = $1`,
      [userId]
    );
    return result.rows[0]?.id ?? null;
  }

  async createClassroom(params: {
    teacherId: string;
    name: string;
    gradeLevel: string;
    schoolId?: string;
  }): Promise<ClassroomRow> {
    const joinCode = nanoid(6);
    const result = await this.pool.query<ClassroomRow>(
      `INSERT INTO classrooms (teacher_id, name, grade_level, school_id, join_code)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, teacher_id AS "teacherId", school_id AS "schoolId",
                 name, grade_level AS "gradeLevel", join_code AS "joinCode",
                 is_active AS "isActive", login_code AS "loginCode", settings, created_at AS "createdAt"`,
      [params.teacherId, params.name, params.gradeLevel, params.schoolId ?? null, joinCode]
    );
    return result.rows[0]!;
  }

  async findClassroomsByTeacherId(teacherId: string): Promise<ClassroomRow[]> {
    const result = await this.pool.query<ClassroomRow>(
      `SELECT id, teacher_id AS "teacherId", school_id AS "schoolId",
              name, grade_level AS "gradeLevel", join_code AS "joinCode",
              is_active AS "isActive", login_code AS "loginCode", settings, created_at AS "createdAt"
       FROM classrooms
       WHERE teacher_id = $1 AND is_active = true
       ORDER BY created_at DESC`,
      [teacherId]
    );
    return result.rows;
  }

  async findClassroomByJoinCode(joinCode: string): Promise<ClassroomRow | null> {
    const result = await this.pool.query<ClassroomRow>(
      `SELECT id, teacher_id AS "teacherId", school_id AS "schoolId",
              name, grade_level AS "gradeLevel", join_code AS "joinCode",
              is_active AS "isActive", settings, created_at AS "createdAt"
       FROM classrooms
       WHERE join_code = $1 AND is_active = true`,
      [joinCode]
    );
    return result.rows[0] ?? null;
  }

  async findClassroomById(id: string): Promise<ClassroomRow | null> {
    const result = await this.pool.query<ClassroomRow>(
      `SELECT id, teacher_id AS "teacherId", school_id AS "schoolId",
              name, grade_level AS "gradeLevel", join_code AS "joinCode",
              is_active AS "isActive", settings, created_at AS "createdAt"
       FROM classrooms
       WHERE id = $1`,
      [id]
    );
    return result.rows[0] ?? null;
  }

  async enrollStudent(classroomId: string, studentId: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO class_enrollments (classroom_id, student_id)
       VALUES ($1, $2)
       ON CONFLICT (classroom_id, student_id)
       DO UPDATE SET removed_at = NULL`,
      [classroomId, studentId]
    );
  }

  async isStudentEnrolled(classroomId: string, studentId: string): Promise<boolean> {
    const result = await this.pool.query(
      `SELECT 1 FROM class_enrollments
       WHERE classroom_id = $1 AND student_id = $2 AND removed_at IS NULL`,
      [classroomId, studentId]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async removeStudent(classroomId: string, studentId: string): Promise<void> {
    await this.pool.query(
      `UPDATE class_enrollments SET removed_at = NOW()
       WHERE classroom_id = $1 AND student_id = $2 AND removed_at IS NULL`,
      [classroomId, studentId]
    );
  }

  async getClassroomStudents(classroomId: string): Promise<EnrolledStudentRow[]> {
    const result = await this.pool.query<EnrolledStudentRow>(
      `SELECT s.id AS "studentId", s.display_name AS "displayName",
              s.xp_total AS "xpTotal", ce.enrolled_at AS "enrolledAt",
              (s.picture_password_hash IS NOT NULL) AS "hasPicturePassword",
              COALESCE(${loginCreatedBy('c.teacher_id')} AND u.id IS NOT NULL AND u.deleted_at IS NULL, false) AS "canManageLogin"
       FROM class_enrollments ce
       JOIN classrooms c ON c.id = ce.classroom_id
       JOIN students s ON s.id = ce.student_id
       LEFT JOIN users u ON u.id = s.user_id
       WHERE ce.classroom_id = $1 AND ce.removed_at IS NULL
       ORDER BY s.display_name ASC`,
      [classroomId]
    );
    return result.rows;
  }

  /** The student's login, only if this teacher created it on the classroom page. */
  async findLoginCreatedBy(studentId: string, teacherId: string): Promise<{ userId: string; loginEmail: string; displayName: string } | null> {
    const result = await this.pool.query<{ userId: string; loginEmail: string; displayName: string }>(
      `SELECT u.id AS "userId", u.email AS "loginEmail", s.display_name AS "displayName"
       FROM students s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = $1 AND ${loginCreatedBy('$2')} AND u.deleted_at IS NULL`,
      [studentId, teacherId]
    );
    return result.rows[0] ?? null;
  }

  /** Sets, rotates (new code) or clears (null) the class login code. */
  async setLoginCode(classroomId: string, loginCode: string | null): Promise<void> {
    await this.pool.query(`UPDATE classrooms SET login_code = $2 WHERE id = $1`, [classroomId, loginCode]);
  }

  /** New picture password; also clears any lockout, since the teacher just reset it. */
  async setPicturePassword(studentId: string, hash: string): Promise<void> {
    await this.pool.query(
      `UPDATE students SET picture_password_hash = $2, picture_login_failures = 0, picture_login_locked_until = NULL
       WHERE id = $1`,
      [studentId, hash]
    );
  }

  async getClassroomStudentProgress(classroomId: string): Promise<StudentProgressRow[]> {
    const result = await this.pool.query<StudentProgressRow>(
      `SELECT s.id AS "studentId", s.display_name AS "displayName", s.xp_total AS "xpTotal",
              COUNT(sm.skill_id) FILTER (WHERE sm.total_attempts > 0)::int AS "skillsPracticed",
              COUNT(sm.mastered_at)::int AS "skillsMastered",
              COALESCE(SUM(sm.total_attempts), 0)::int AS "totalAttempts",
              COALESCE(SUM(sm.total_correct), 0)::int AS "totalCorrect",
              GREATEST(s.last_active_at, MAX(sm.last_practiced_at)) AS "lastActiveAt"
       FROM class_enrollments ce
       JOIN students s ON s.id = ce.student_id
       LEFT JOIN skill_mastery sm ON sm.student_id = s.id
       WHERE ce.classroom_id = $1 AND ce.removed_at IS NULL
       GROUP BY s.id
       ORDER BY s.display_name ASC`,
      [classroomId]
    );
    return result.rows;
  }

  async createAssignment(params: {
    teacherId: string;
    classroomId: string;
    name: string;
    skillIds: string[];
    dueDate?: string;
  }): Promise<AssignmentRow> {
    const result = await this.pool.query<AssignmentRow>(
      `INSERT INTO assignments (teacher_id, classroom_id, name, skill_ids, due_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, teacher_id AS "teacherId", classroom_id AS "classroomId",
                 name, skill_ids AS "skillIds", due_date AS "dueDate",
                 created_at AS "createdAt"`,
      [params.teacherId, params.classroomId, params.name, params.skillIds, params.dueDate ?? null]
    );
    return result.rows[0]!;
  }

  async findAssignmentsByClassroom(classroomId: string): Promise<AssignmentRow[]> {
    const result = await this.pool.query<AssignmentRow>(
      `SELECT id, teacher_id AS "teacherId", classroom_id AS "classroomId",
              name, skill_ids AS "skillIds", due_date AS "dueDate",
              created_at AS "createdAt"
       FROM assignments
       WHERE classroom_id = $1
       ORDER BY created_at DESC`,
      [classroomId]
    );
    return result.rows;
  }

  async findAssignmentById(id: string): Promise<AssignmentRow | null> {
    const result = await this.pool.query<AssignmentRow>(
      `SELECT id, teacher_id AS "teacherId", classroom_id AS "classroomId",
              name, skill_ids AS "skillIds", due_date AS "dueDate",
              created_at AS "createdAt"
       FROM assignments
       WHERE id = $1`,
      [id]
    );
    return result.rows[0] ?? null;
  }
}
