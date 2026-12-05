/**
 * Classroom service — business logic for classrooms, enrollments, and assignments.
 */
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { UserRole } from '@cognimesh/shared-types';
import { Errors } from '../../middleware/error-handler.js';
import type { AuthService } from '../auth/auth.service.js';
import { PICTURES, generateLoginCode, generatePicturePassword, pictureSecret } from '../auth/picture-password.js';
import type { ClassroomRepository } from './classroom.repository.js';

type RequestingUser = { sub: string; role: UserRole; studentId?: string };

// Excludes visually ambiguous characters (0/O, 1/I/l) — these credentials
// get handwritten onto cards or read aloud to K-8 students, so ambiguity
// costs a teacher a support request, not just an inconvenience.
const CREDENTIAL_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PICTURE_BCRYPT_ROUNDS = 12;

const STRUGGLING_MIN_ATTEMPTS = 10;
const STRUGGLING_MAX_ACCURACY = 60;
const INACTIVE_AFTER_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export type AttentionReason = 'not_started' | 'struggling' | 'inactive';

export interface StudentProgress {
  studentId: string;
  displayName: string;
  xpTotal: number;
  skillsPracticed: number;
  skillsMastered: number;
  accuracy: number | null;
  lastActiveAt: string | null;
  attention: AttentionReason | null;
}

export interface ClassroomProgress {
  classroomId: string;
  summary: { students: number; activeThisWeek: number; accuracy: number | null; skillsMastered: number };
  students: StudentProgress[];
}

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : null);

function generatePassword(length = 10): string {
  return Array.from(crypto.randomBytes(length))
    .map((b) => CREDENTIAL_ALPHABET[b % CREDENTIAL_ALPHABET.length])
    .join('');
}

export class ClassroomService {
  constructor(
    private readonly repo: ClassroomRepository,
    private readonly authService: AuthService,
  ) {}

  /** Resolve teacher table ID from JWT sub (user ID), or throw 404. */
  private async resolveTeacherId(userId: string): Promise<string> {
    const teacherId = await this.repo.findTeacherIdByUserId(userId);
    if (!teacherId) {
      throw Errors.notFound('teacher', userId);
    }
    return teacherId;
  }

  /** Resolve student table ID from JWT sub (user ID), or throw 404. */
  private async resolveStudentId(userId: string): Promise<string> {
    const studentId = await this.repo.findStudentIdByUserId(userId);
    if (!studentId) {
      throw Errors.notFound('student', userId);
    }
    return studentId;
  }

  async createClassroom(
    userId: string,
    input: { name: string; gradeLevel: string; schoolId?: string | undefined }
  ) {
    const teacherId = await this.resolveTeacherId(userId);
    return this.repo.createClassroom({
      teacherId,
      name: input.name,
      gradeLevel: input.gradeLevel,
      ...(input.schoolId != null && { schoolId: input.schoolId }),
    });
  }

  async getTeacherClassrooms(userId: string) {
    const teacherId = await this.resolveTeacherId(userId);
    return this.repo.findClassroomsByTeacherId(teacherId);
  }

  async joinClassroom(userId: string, joinCode: string) {
    const studentId = await this.resolveStudentId(userId);

    const classroom = await this.repo.findClassroomByJoinCode(joinCode);
    if (!classroom) {
      throw Errors.notFound('classroom', joinCode);
    }

    await this.repo.enrollStudent(classroom.id, studentId);
    return classroom;
  }

  private async ownedClassroom(classroomId: string, requestingUserId: string) {
    const teacherId = await this.resolveTeacherId(requestingUserId);
    const classroom = await this.repo.findClassroomById(classroomId);
    if (!classroom) {
      throw Errors.notFound('classroom', classroomId);
    }
    if (classroom.teacherId !== teacherId) {
      throw Errors.forbidden('You do not own this classroom');
    }
    return classroom;
  }

  /** Turns on picture login for the class, or replaces its code (old code stops working). */
  async rotateLoginCode(classroomId: string, requestingUserId: string): Promise<{ loginCode: string }> {
    await this.ownedClassroom(classroomId, requestingUserId);
    for (let attempt = 0; attempt < 5; attempt++) {
      const loginCode = generateLoginCode();
      try {
        await this.repo.setLoginCode(classroomId, loginCode);
        return { loginCode };
      } catch (err) {
        if ((err as { code?: string }).code !== '23505') throw err; // unique_violation: try another code
      }
    }
    throw Errors.internal('Could not generate a unique class code. Try again.');
  }

  async disableLoginCode(classroomId: string, requestingUserId: string): Promise<void> {
    await this.ownedClassroom(classroomId, requestingUserId);
    await this.repo.setLoginCode(classroomId, null);
  }

  /** New random picture password for a student in the class; returned once, for the teacher to print. */
  async resetPicturePassword(classroomId: string, studentId: string, requestingUserId: string) {
    await this.loginCreatedByThisTeacher(classroomId, studentId, requestingUserId);
    const pictures = generatePicturePassword();
    await this.repo.setPicturePassword(studentId, await bcrypt.hash(pictureSecret(pictures), PICTURE_BCRYPT_ROUNDS));
    return { studentId, pictures: pictures.map((id) => PICTURES.find((p) => p.id === id)!) };
  }

  /**
   * New temporary password, returned once for the teacher to hand over.
   * Before this, a forgotten password meant a new account and losing the
   * student's progress.
   */
  async resetStudentPassword(classroomId: string, studentId: string, requestingUserId: string) {
    const login = await this.loginCreatedByThisTeacher(classroomId, studentId, requestingUserId);
    const temporaryPassword = generatePassword();
    await this.authService.replacePassword(login.userId, temporaryPassword);
    return { studentId, displayName: login.displayName, loginEmail: login.loginEmail, temporaryPassword };
  }

  /**
   * Only the teacher who created a student's login may reset it. Any student
   * can join another class with its join code, and that class's teacher must
   * not be able to take the account over.
   */
  private async loginCreatedByThisTeacher(classroomId: string, studentId: string, requestingUserId: string) {
    const classroom = await this.ownedClassroom(classroomId, requestingUserId);
    if (!(await this.repo.isStudentEnrolled(classroomId, studentId))) {
      throw Errors.notFound('student', studentId);
    }
    const login = await this.repo.findLoginCreatedBy(studentId, classroom.teacherId);
    if (!login) {
      throw Errors.forbidden("Only the teacher who made this student's login can reset it.");
    }
    return login;
  }

  async getClassroomRoster(classroomId: string, requestingUserId: string) {
    const teacherId = await this.resolveTeacherId(requestingUserId);

    const classroom = await this.repo.findClassroomById(classroomId);
    if (!classroom) {
      throw Errors.notFound('classroom', classroomId);
    }
    if (classroom.teacherId !== teacherId) {
      throw Errors.forbidden('You do not own this classroom');
    }

    return this.repo.getClassroomStudents(classroomId);
  }

  /**
   * Creates a new student account and enrolls it in this classroom in one
   * step — the only way a new student account gets created now that direct
   * self-registration is blocked (see auth.router.ts POST /register/student).
   * This is COPPA's "school official" consent basis: the school (via the
   * teacher) is providing notice/consent on the parent's behalf, so unlike
   * self-registration there's no parent-consent step to collect here. The
   * login is a synthetic address, not a real one — the teacher relays the
   * returned credentials to the student once, and can later reset them
   * (resetStudentPassword).
   */
  async provisionStudent(
    userId: string,
    classroomId: string,
    input: { displayName: string }
  ): Promise<{ studentId: string; loginEmail: string; temporaryPassword: string; displayName: string; gradeLevel: string }> {
    const teacherId = await this.resolveTeacherId(userId);

    const classroom = await this.repo.findClassroomById(classroomId);
    if (!classroom) {
      throw Errors.notFound('classroom', classroomId);
    }
    if (classroom.teacherId !== teacherId) {
      throw Errors.forbidden('You do not own this classroom');
    }

    const loginEmail = `roster-${crypto.randomBytes(8).toString('hex')}@cognimesh.local`;
    const temporaryPassword = generatePassword();

    const { studentId } = await this.authService.createStudentRecord({
      email: loginEmail,
      password: temporaryPassword,
      displayName: input.displayName,
      gradeLevel: classroom.gradeLevel,
    }, teacherId);

    await this.repo.enrollStudent(classroomId, studentId);

    return {
      studentId,
      loginEmail,
      temporaryPassword,
      displayName: input.displayName,
      gradeLevel: classroom.gradeLevel,
    };
  }

  async createAssignment(
    userId: string,
    classroomId: string,
    input: { name: string; skillIds: string[]; dueDate?: string | undefined }
  ) {
    const teacherId = await this.resolveTeacherId(userId);

    const classroom = await this.repo.findClassroomById(classroomId);
    if (!classroom) {
      throw Errors.notFound('classroom', classroomId);
    }
    if (classroom.teacherId !== teacherId) {
      throw Errors.forbidden('You do not own this classroom');
    }

    return this.repo.createAssignment({
      teacherId,
      classroomId,
      name: input.name,
      skillIds: input.skillIds,
      ...(input.dueDate != null && { dueDate: input.dueDate }),
    });
  }

  async getClassroomById(classroomId: string, requestingUser: RequestingUser) {
    const classroom = await this.repo.findClassroomById(classroomId);
    if (!classroom) {
      throw Errors.notFound('classroom', classroomId);
    }
    await this.assertClassroomAccess(classroom, requestingUser);
    return classroom;
  }

  async removeStudent(classroomId: string, studentId: string, requestingUserId: string) {
    const teacherId = await this.resolveTeacherId(requestingUserId);

    const classroom = await this.repo.findClassroomById(classroomId);
    if (!classroom) {
      throw Errors.notFound('classroom', classroomId);
    }
    if (classroom.teacherId !== teacherId) {
      throw Errors.forbidden('You do not own this classroom');
    }

    await this.repo.removeStudent(classroomId, studentId);
  }

  async getClassroomAssignments(classroomId: string, requestingUser: RequestingUser) {
    const classroom = await this.repo.findClassroomById(classroomId);
    if (!classroom) {
      throw Errors.notFound('classroom', classroomId);
    }
    await this.assertClassroomAccess(classroom, requestingUser);
    return this.repo.findAssignmentsByClassroom(classroomId);
  }

  /**
   * Per-student learning progress for a classroom. Owning teacher or admin
   * only — unlike the roster, enrolled students must not see classmates'
   * accuracy.
   */
  async getClassroomProgress(
    classroomId: string,
    requestingUser: RequestingUser,
    now = new Date()
  ): Promise<ClassroomProgress> {
    const classroom = await this.repo.findClassroomById(classroomId);
    if (!classroom) {
      throw Errors.notFound('classroom', classroomId);
    }
    if (requestingUser.role !== 'admin') {
      const teacherId =
        requestingUser.role === 'teacher' ? await this.repo.findTeacherIdByUserId(requestingUser.sub) : null;
      if (!teacherId || teacherId !== classroom.teacherId) {
        throw Errors.forbidden('Only the classroom teacher can view class progress');
      }
    }

    const rows = await this.repo.getClassroomStudentProgress(classroomId);
    const inactiveBefore = now.getTime() - INACTIVE_AFTER_DAYS * DAY_MS;

    const students = rows.map((row): StudentProgress => {
      const accuracy = percent(row.totalCorrect, row.totalAttempts);
      const lastActive = row.lastActiveAt ? new Date(row.lastActiveAt) : null;
      let attention: AttentionReason | null = null;
      if (row.totalAttempts === 0) attention = 'not_started';
      else if (row.totalAttempts >= STRUGGLING_MIN_ATTEMPTS && accuracy! < STRUGGLING_MAX_ACCURACY) attention = 'struggling';
      else if (!lastActive || lastActive.getTime() < inactiveBefore) attention = 'inactive';
      return {
        studentId: row.studentId,
        displayName: row.displayName,
        xpTotal: row.xpTotal,
        skillsPracticed: row.skillsPracticed,
        skillsMastered: row.skillsMastered,
        accuracy,
        lastActiveAt: lastActive ? lastActive.toISOString() : null,
        attention,
      };
    });

    const totalAttempts = rows.reduce((sum, r) => sum + r.totalAttempts, 0);
    const totalCorrect = rows.reduce((sum, r) => sum + r.totalCorrect, 0);
    return {
      classroomId,
      summary: {
        students: rows.length,
        activeThisWeek: students.filter((s) => s.lastActiveAt && new Date(s.lastActiveAt).getTime() >= inactiveBefore).length,
        accuracy: percent(totalCorrect, totalAttempts),
        skillsMastered: rows.reduce((sum, r) => sum + r.skillsMastered, 0),
      },
      students,
    };
  }

  /** Teachers may only access classrooms they own; students only ones they're enrolled in. */
  private async assertClassroomAccess(
    classroom: { id: string; teacherId: string },
    user: RequestingUser
  ): Promise<void> {
    if (user.role === 'admin') return;

    if (user.role === 'teacher') {
      const teacherId = await this.repo.findTeacherIdByUserId(user.sub);
      if (teacherId && teacherId === classroom.teacherId) return;
    }

    if (user.role === 'student' && user.studentId) {
      const enrolled = await this.repo.isStudentEnrolled(classroom.id, user.studentId);
      if (enrolled) return;
    }

    throw Errors.forbidden('You do not have access to this classroom');
  }
}
