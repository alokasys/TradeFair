/**
 * classroom.repository.test.ts — Unit tests for ClassroomRepository with mocked pg Pool.
 */
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import type { Pool } from 'pg';
import { ClassroomRepository } from './classroom.repository.js';

type MockPool = { query: Mock };

function createMockPool(): MockPool {
  return { query: vi.fn() };
}

describe('ClassroomRepository', () => {
  let pool: MockPool;
  let repo: ClassroomRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    pool = createMockPool();
    repo = new ClassroomRepository(pool as unknown as Pool);
  });

  describe('findTeacherIdByUserId', () => {
    it('should return teacher id when found', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 'teacher-1' }] });

      const result = await repo.findTeacherIdByUserId('user-1');
      expect(result).toBe('teacher-1');
    });

    it('should return null when teacher not found', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findTeacherIdByUserId('user-1');
      expect(result).toBeNull();
    });
  });

  describe('findStudentIdByUserId', () => {
    it('should return student id when found', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 'student-1' }] });

      const result = await repo.findStudentIdByUserId('user-1');
      expect(result).toBe('student-1');
    });

    it('should return null when student not found', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findStudentIdByUserId('user-1');
      expect(result).toBeNull();
    });
  });

  describe('createClassroom', () => {
    it('should create a classroom with join code', async () => {
      const mockRow = {
        id: 'classroom-1',
        teacherId: 'teacher-1',
        name: 'Grade 3-A',
        gradeLevel: '3',
        joinCode: 'ABC123',
        isActive: true,
        settings: {},
        createdAt: new Date(),
      };
      pool.query.mockResolvedValue({ rows: [mockRow] });

      const result = await repo.createClassroom({
        teacherId: 'teacher-1',
        name: 'Grade 3-A',
        gradeLevel: '3',
      });

      expect(result.joinCode).toBeDefined();
      expect(result.joinCode!.length).toBe(6);
      expect(result.isActive).toBe(true);
    });

    it('should include schoolId when provided', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await repo.createClassroom({
        teacherId: 'teacher-1',
        name: 'Grade 3-A',
        gradeLevel: '3',
        schoolId: 'school-1',
      });

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('school_id'),
        expect.arrayContaining(['teacher-1', 'Grade 3-A', '3', 'school-1'])
      );
    });
  });

  describe('findClassroomsByTeacherId', () => {
    it('should return all classrooms for a teacher', async () => {
      const classrooms = [
        { id: 'c1', teacherId: 't1', name: 'Class A', gradeLevel: '3', joinCode: 'ABC123', isActive: true, settings: {}, createdAt: new Date() },
        { id: 'c2', teacherId: 't1', name: 'Class B', gradeLevel: '4', joinCode: 'DEF456', isActive: true, settings: {}, createdAt: new Date() },
      ];
      pool.query.mockResolvedValue({ rows: classrooms });

      const result = await repo.findClassroomsByTeacherId('t1');
      expect(result).toHaveLength(2);
      expect(result[0]?.name).toBe('Class A');
    });

    it('should return empty array when no classrooms', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findClassroomsByTeacherId('t1');
      expect(result).toEqual([]);
    });
  });

  describe('findClassroomByJoinCode', () => {
    it('should return classroom for active join code', async () => {
      const mockClassroom = {
        id: 'classroom-1',
        teacherId: 'teacher-1',
        name: 'Grade 3-A',
        gradeLevel: '3',
        joinCode: 'ABC123',
        isActive: true,
        settings: {},
        createdAt: new Date(),
      };
      pool.query.mockResolvedValue({ rows: [mockClassroom] });

      const result = await repo.findClassroomByJoinCode('ABC123');
      expect(result).toEqual(mockClassroom);
    });

    it('should return null for inactive classroom', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findClassroomByJoinCode('INACTIVE');
      expect(result).toBeNull();
    });

    it('should return null for non-existent code', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findClassroomByJoinCode('NONEXIST');
      expect(result).toBeNull();
    });
  });

  describe('findClassroomById', () => {
    it('should return classroom when it exists', async () => {
      const mockClassroom = {
        id: 'classroom-1',
        teacherId: 'teacher-1',
        name: 'Grade 3-A',
        gradeLevel: '3',
        joinCode: 'ABC123',
        isActive: true,
        settings: {},
        createdAt: new Date(),
      };
      pool.query.mockResolvedValue({ rows: [mockClassroom] });

      const result = await repo.findClassroomById('classroom-1');
      expect(result).toEqual(mockClassroom);
    });

    it('should return null when classroom does not exist', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findClassroomById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('enrollStudent', () => {
    it('should enroll a student in a classroom', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      await repo.enrollStudent('classroom-1', 'student-1');
      expect(pool.query).toHaveBeenCalled();
    });

    it('should re-enroll a previously removed student', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      await repo.enrollStudent('classroom-1', 'student-1');
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('ON CONFLICT'),
        ['classroom-1', 'student-1']
      );
    });
  });

  describe('isStudentEnrolled', () => {
    it('should return true when student is enrolled', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      const result = await repo.isStudentEnrolled('classroom-1', 'student-1');
      expect(result).toBe(true);
    });

    it('should return false when student is not enrolled', async () => {
      pool.query.mockResolvedValue({ rowCount: 0 });

      const result = await repo.isStudentEnrolled('classroom-1', 'student-1');
      expect(result).toBe(false);
    });

    it('should return false when student was removed', async () => {
      pool.query.mockResolvedValue({ rowCount: 0 });

      const result = await repo.isStudentEnrolled('classroom-1', 'student-1');
      expect(result).toBe(false);
    });
  });

  describe('removeStudent', () => {
    it('should soft-remove a student from a classroom', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      await repo.removeStudent('classroom-1', 'student-1');
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('removed_at'),
        ['classroom-1', 'student-1']
      );
    });
  });

  describe('getClassroomStudents', () => {
    it('should return roster of active students', async () => {
      const students = [
        { studentId: 's1', displayName: 'Alice', xpTotal: 100, enrolledAt: new Date(), hasPicturePassword: false, canManageLogin: false },
        { studentId: 's2', displayName: 'Bob', xpTotal: 50, enrolledAt: new Date(), hasPicturePassword: true, canManageLogin: true },
      ];
      pool.query.mockResolvedValue({ rows: students });

      const result = await repo.getClassroomStudents('classroom-1');
      expect(result).toHaveLength(2);
      expect(result[0]?.displayName).toBe('Alice');
    });

    it('should return empty array for empty class', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.getClassroomStudents('classroom-1');
      expect(result).toEqual([]);
    });
  });

  describe('findLoginCreatedBy', () => {
    it('should return login info when teacher created the student', async () => {
      const loginInfo = {
        userId: 'user-1',
        loginEmail: 'student@example.com',
        displayName: 'Alice',
      };
      pool.query.mockResolvedValue({ rows: [loginInfo] });

      const result = await repo.findLoginCreatedBy('student-1', 'teacher-1');
      expect(result).toEqual(loginInfo);
    });

    it('should return null when teacher did not create the student', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findLoginCreatedBy('student-1', 'teacher-1');
      expect(result).toBeNull();
    });
  });

  describe('setLoginCode', () => {
    it('should set a new login code', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      await repo.setLoginCode('classroom-1', 'ABC123');
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('login_code'),
        ['classroom-1', 'ABC123']
      );
    });

    it('should clear the login code when null', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      await repo.setLoginCode('classroom-1', null);
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('login_code'),
        ['classroom-1', null]
      );
    });
  });

  describe('setPicturePassword', () => {
    it('should set picture password and clear lockout', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      await repo.setPicturePassword('student-1', 'hash-abc');
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('picture_password_hash'),
        ['student-1', 'hash-abc']
      );
    });
  });

  describe('getClassroomStudentProgress', () => {
    it('should return progress for all students in classroom', async () => {
      const progressData = [
        {
          studentId: 's1',
          displayName: 'Alice',
          xpTotal: 100,
          skillsPracticed: 5,
          skillsMastered: 3,
          totalAttempts: 50,
          totalCorrect: 40,
          lastActiveAt: new Date(),
        },
        {
          studentId: 's2',
          displayName: 'Bob',
          xpTotal: 50,
          skillsPracticed: 3,
          skillsMastered: 1,
          totalAttempts: 20,
          totalCorrect: 10,
          lastActiveAt: new Date(),
        },
      ];
      pool.query.mockResolvedValue({ rows: progressData });

      const result = await repo.getClassroomStudentProgress('classroom-1');
      expect(result).toHaveLength(2);
      expect(result[0]?.studentId).toBe('s1');
    });

    it('should return empty array when no students', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.getClassroomStudentProgress('classroom-1');
      expect(result).toEqual([]);
    });
  });

  describe('createAssignment', () => {
    it('should create a new assignment', async () => {
      const assignment = {
        id: 'a1',
        teacherId: 'teacher-1',
        classroomId: 'c1',
        name: 'Multiplication Practice',
        skillIds: ['skill-1', 'skill-2'],
        dueDate: null,
        createdAt: new Date(),
      };
      pool.query.mockResolvedValue({ rows: [assignment] });

      const result = await repo.createAssignment({
        teacherId: 'teacher-1',
        classroomId: 'c1',
        name: 'Multiplication Practice',
        skillIds: ['skill-1', 'skill-2'],
      });
      expect(result).toEqual(assignment);
    });

    it('should include due date when provided', async () => {
      const assignment = {
        id: 'a1',
        teacherId: 'teacher-1',
        classroomId: 'c1',
        name: 'Multiplication Practice',
        skillIds: ['skill-1'],
        dueDate: new Date('2025-01-01'),
        createdAt: new Date(),
      };
      pool.query.mockResolvedValue({ rows: [assignment] });

      await repo.createAssignment({
        teacherId: 'teacher-1',
        classroomId: 'c1',
        name: 'Multiplication Practice',
        skillIds: ['skill-1'],
        dueDate: '2025-01-01T00:00:00Z',
      });

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('due_date'),
        expect.arrayContaining(['2025-01-01T00:00:00Z'])
      );
    });
  });

  describe('findAssignmentsByClassroom', () => {
    it('should return all assignments for a classroom', async () => {
      const assignments = [
        { id: 'a1', teacherId: 't1', classroomId: 'c1', name: 'Assignment 1', skillIds: ['skill-1'], dueDate: null, createdAt: new Date() },
        { id: 'a2', teacherId: 't1', classroomId: 'c1', name: 'Assignment 2', skillIds: ['skill-2'], dueDate: null, createdAt: new Date() },
      ];
      pool.query.mockResolvedValue({ rows: assignments });

      const result = await repo.findAssignmentsByClassroom('c1');
      expect(result).toHaveLength(2);
    });

    it('should return empty array when no assignments', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findAssignmentsByClassroom('c1');
      expect(result).toEqual([]);
    });
  });

  describe('findAssignmentById', () => {
    it('should return assignment when it exists', async () => {
      const assignment = {
        id: 'a1',
        teacherId: 't1',
        classroomId: 'c1',
        name: 'Assignment 1',
        skillIds: ['skill-1'],
        dueDate: null,
        createdAt: new Date(),
      };
      pool.query.mockResolvedValue({ rows: [assignment] });

      const result = await repo.findAssignmentById('a1');
      expect(result).toEqual(assignment);
    });

    it('should return null when assignment does not exist', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findAssignmentById('nonexistent');
      expect(result).toBeNull();
    });
  });
});
