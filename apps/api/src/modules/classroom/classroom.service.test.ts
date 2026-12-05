import { describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

import { ClassroomService } from './classroom.service.js';
import type { ClassroomRepository } from './classroom.repository.js';
import type { AuthService } from '../auth/auth.service.js';

const CLASSROOM = { id: 'class1', teacherId: 'teacher-a', name: '3rd Grade', gradeLevel: '3' };

function makeRepo(overrides: Partial<ClassroomRepository> = {}): ClassroomRepository {
  return {
    findClassroomById: vi.fn().mockResolvedValue(CLASSROOM),
    findTeacherIdByUserId: vi.fn().mockResolvedValue(null),
    findStudentIdByUserId: vi.fn().mockResolvedValue('student-1'),
    isStudentEnrolled: vi.fn().mockResolvedValue(false),
    findAssignmentsByClassroom: vi.fn().mockResolvedValue([]),
    enrollStudent: vi.fn().mockResolvedValue(undefined),
    createClassroom: vi.fn().mockResolvedValue({ id: 'new-class' }),
    findClassroomsByTeacherId: vi.fn().mockResolvedValue([]),
    findClassroomByJoinCode: vi.fn().mockResolvedValue(CLASSROOM),
    getClassroomStudents: vi.fn().mockResolvedValue([]),
    createAssignment: vi.fn().mockResolvedValue({ id: 'a1' }),
    removeStudent: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as ClassroomRepository;
}

function makeAuthService(overrides: Partial<AuthService> = {}): AuthService {
  return {
    createStudentRecord: vi.fn().mockResolvedValue({ user: { id: 'user-new' }, studentId: 'student-new' }),
    ...overrides,
  } as unknown as AuthService;
}

describe('ClassroomService.getClassroomById — access control', () => {
  it('allows the owning teacher', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a') });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-teacher-a', role: 'teacher' })
    ).resolves.toEqual(CLASSROOM);
  });

  it('rejects a teacher who does not own the classroom (IDOR)', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-b') });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-teacher-b', role: 'teacher' })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('allows a student enrolled in the classroom', async () => {
    const repo = makeRepo({ isStudentEnrolled: vi.fn().mockResolvedValue(true) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-s1', role: 'student', studentId: 'student-1' })
    ).resolves.toEqual(CLASSROOM);
  });

  it('rejects a student not enrolled in the classroom', async () => {
    const repo = makeRepo({ isStudentEnrolled: vi.fn().mockResolvedValue(false) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-s2', role: 'student', studentId: 'student-2' })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rejects a parent (classrooms are not exposed to the parent role)', async () => {
    const repo = makeRepo();
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-parent', role: 'parent' })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('allows admins unconditionally', async () => {
    const repo = makeRepo();
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-admin', role: 'admin' })
    ).resolves.toEqual(CLASSROOM);
  });

  it('404s when the classroom does not exist', async () => {
    const repo = makeRepo({ findClassroomById: vi.fn().mockResolvedValue(null) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('missing', { sub: 'user-admin', role: 'admin' })
    ).rejects.toMatchObject({ statusCode: 404, message: 'classroom not found: missing' });
  });

  it('never authorizes via the teacher branch for a non-teacher role, even if a teacher record matches', async () => {
    // Guards against the teacher-role check itself being bypassed: a
    // parent whose sub happens to resolve to this classroom's teacherId
    // (should never happen in practice) must still be denied.
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue(CLASSROOM.teacherId) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-parent', role: 'parent' })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('never authorizes via the student branch for a non-student role, even if enrolled', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue(null),
      isStudentEnrolled: vi.fn().mockResolvedValue(true),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-t', role: 'teacher', studentId: 'student-1' })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('the final denial carries a distinct message from ownership/enrollment denials', async () => {
    const repo = makeRepo();
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-parent', role: 'parent' })
    ).rejects.toMatchObject({ message: 'You do not have access to this classroom' });
  });
});

describe('ClassroomService.getClassroomAssignments — access control', () => {
  it('rejects a student not enrolled in the classroom', async () => {
    const repo = makeRepo({ isStudentEnrolled: vi.fn().mockResolvedValue(false) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomAssignments('class1', { sub: 'user-s2', role: 'student', studentId: 'student-2' })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('allows an enrolled student and returns assignments', async () => {
    const repo = makeRepo({
      isStudentEnrolled: vi.fn().mockResolvedValue(true),
      findAssignmentsByClassroom: vi.fn().mockResolvedValue([{ id: 'a1' }]),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomAssignments('class1', { sub: 'user-s1', role: 'student', studentId: 'student-1' })
    ).resolves.toEqual([{ id: 'a1' }]);
  });

  it('404s when the classroom does not exist', async () => {
    const repo = makeRepo({ findClassroomById: vi.fn().mockResolvedValue(null) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomAssignments('missing', { sub: 'user-admin', role: 'admin' })
    ).rejects.toMatchObject({ statusCode: 404, message: 'classroom not found: missing' });
  });
});

describe('ClassroomService.createClassroom', () => {
  it('resolves the teacher id and creates the classroom, including schoolId when given', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      createClassroom: vi.fn().mockResolvedValue({ id: 'new-class' }),
    });
    const service = new ClassroomService(repo, makeAuthService());

    const result = await service.createClassroom('user-teacher-a', {
      name: '4th Grade',
      gradeLevel: '4',
      schoolId: 'school-1',
    });

    expect(repo.createClassroom).toHaveBeenCalledWith({
      teacherId: 'teacher-a',
      name: '4th Grade',
      gradeLevel: '4',
      schoolId: 'school-1',
    });
    expect(result).toEqual({ id: 'new-class' });
  });

  it('omits schoolId entirely when not provided', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      createClassroom: vi.fn().mockResolvedValue({ id: 'new-class' }),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await service.createClassroom('user-teacher-a', { name: '4th Grade', gradeLevel: '4' });

    const callArg = (repo.createClassroom as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(callArg).not.toHaveProperty('schoolId');
  });

  it('404s when the requesting user has no teacher record', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue(null) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.createClassroom('user-x', { name: '4th Grade', gradeLevel: '4' })
    ).rejects.toMatchObject({ statusCode: 404, message: 'teacher not found: user-x' });
  });
});

describe('ClassroomService.getTeacherClassrooms', () => {
  it('returns classrooms for the resolved teacher id', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      findClassroomsByTeacherId: vi.fn().mockResolvedValue([CLASSROOM]),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(service.getTeacherClassrooms('user-teacher-a')).resolves.toEqual([CLASSROOM]);
    expect(repo.findClassroomsByTeacherId).toHaveBeenCalledWith('teacher-a');
  });

  it('404s when the requesting user has no teacher record', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue(null) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(service.getTeacherClassrooms('user-x')).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('ClassroomService.joinClassroom', () => {
  it('resolves the student, finds the classroom by join code, and enrolls', async () => {
    const repo = makeRepo({
      findStudentIdByUserId: vi.fn().mockResolvedValue('student-1'),
      findClassroomByJoinCode: vi.fn().mockResolvedValue(CLASSROOM),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(service.joinClassroom('user-s1', 'JOIN123')).resolves.toEqual(CLASSROOM);
    expect(repo.findClassroomByJoinCode).toHaveBeenCalledWith('JOIN123');
    expect(repo.enrollStudent).toHaveBeenCalledWith(CLASSROOM.id, 'student-1');
  });

  it('404s when no classroom matches the join code', async () => {
    const repo = makeRepo({
      findStudentIdByUserId: vi.fn().mockResolvedValue('student-1'),
      findClassroomByJoinCode: vi.fn().mockResolvedValue(null),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(service.joinClassroom('user-s1', 'BADCODE')).rejects.toMatchObject({
      statusCode: 404,
      message: 'classroom not found: BADCODE',
    });
    expect(repo.enrollStudent).not.toHaveBeenCalled();
  });

  it('404s when the requesting user has no student record', async () => {
    const repo = makeRepo({ findStudentIdByUserId: vi.fn().mockResolvedValue(null) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(service.joinClassroom('user-x', 'JOIN123')).rejects.toMatchObject({
      statusCode: 404,
      message: 'student not found: user-x',
    });
  });
});

describe('ClassroomService.getClassroomRoster', () => {
  it('returns the roster for the owning teacher', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      getClassroomStudents: vi.fn().mockResolvedValue([{ id: 'student-1' }]),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(service.getClassroomRoster('class1', 'user-teacher-a')).resolves.toEqual([
      { id: 'student-1' },
    ]);
    expect(repo.getClassroomStudents).toHaveBeenCalledWith('class1');
  });

  it('404s when the classroom does not exist', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      findClassroomById: vi.fn().mockResolvedValue(null),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(service.getClassroomRoster('missing', 'user-teacher-a')).rejects.toMatchObject({
      statusCode: 404,
      message: 'classroom not found: missing',
    });
  });

  it('403s for a teacher who does not own the classroom', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-b') });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(service.getClassroomRoster('class1', 'user-teacher-b')).rejects.toMatchObject({
      statusCode: 403,
      message: 'You do not own this classroom',
    });
  });
});

describe('ClassroomService.createAssignment', () => {
  it('creates the assignment with a dueDate when provided', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      createAssignment: vi.fn().mockResolvedValue({ id: 'a1' }),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await service.createAssignment('user-teacher-a', 'class1', {
      name: 'Unit 1',
      skillIds: ['s1', 's2'],
      dueDate: '2026-10-01',
    });

    expect(repo.createAssignment).toHaveBeenCalledWith({
      teacherId: 'teacher-a',
      classroomId: 'class1',
      name: 'Unit 1',
      skillIds: ['s1', 's2'],
      dueDate: '2026-10-01',
    });
  });

  it('omits dueDate entirely when not provided', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      createAssignment: vi.fn().mockResolvedValue({ id: 'a1' }),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await service.createAssignment('user-teacher-a', 'class1', { name: 'Unit 1', skillIds: ['s1'] });

    const callArg = (repo.createAssignment as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(callArg).not.toHaveProperty('dueDate');
  });

  it('404s when the classroom does not exist', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      findClassroomById: vi.fn().mockResolvedValue(null),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.createAssignment('user-teacher-a', 'missing', { name: 'Unit 1', skillIds: [] })
    ).rejects.toMatchObject({ statusCode: 404, message: 'classroom not found: missing' });
  });

  it('403s for a teacher who does not own the classroom', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-b') });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.createAssignment('user-teacher-b', 'class1', { name: 'Unit 1', skillIds: [] })
    ).rejects.toMatchObject({ statusCode: 403, message: 'You do not own this classroom' });
  });
});

describe('ClassroomService.removeStudent', () => {
  it('removes the student for the owning teacher', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a') });
    const service = new ClassroomService(repo, makeAuthService());

    await service.removeStudent('class1', 'student-1', 'user-teacher-a');

    expect(repo.removeStudent).toHaveBeenCalledWith('class1', 'student-1');
  });

  it('404s when the classroom does not exist', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      findClassroomById: vi.fn().mockResolvedValue(null),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.removeStudent('missing', 'student-1', 'user-teacher-a')
    ).rejects.toMatchObject({ statusCode: 404, message: 'classroom not found: missing' });
  });

  it('403s for a teacher who does not own the classroom', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-b') });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.removeStudent('class1', 'student-1', 'user-teacher-b')
    ).rejects.toMatchObject({ statusCode: 403, message: 'You do not own this classroom' });
  });
});

describe('ClassroomService.getClassroomById — additional access-control branches', () => {
  it('403s a teacher role with no teacher record at all (falls through every branch)', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue(null) });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-no-teacher', role: 'teacher' })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('403s a student role with no studentId on the request (never checks enrollment)', async () => {
    const repo = makeRepo();
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.getClassroomById('class1', { sub: 'user-s-no-id', role: 'student' })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(repo.isStudentEnrolled).not.toHaveBeenCalled();
  });
});

describe('ClassroomService.provisionStudent — the only path to a new student account', () => {
  it('creates the account under the classroom\'s own grade level and enrolls it', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a') });
    const createStudentRecord = vi.fn().mockResolvedValue({ user: { id: 'user-new' }, studentId: 'student-new' });
    const service = new ClassroomService(repo, makeAuthService({ createStudentRecord }));

    const result = await service.provisionStudent('user-teacher-a', 'class1', { displayName: 'Alex' });

    expect(createStudentRecord).toHaveBeenCalledWith(
      expect.objectContaining({ displayName: 'Alex', gradeLevel: CLASSROOM.gradeLevel }),
      'teacher-a'
    );
    expect(repo.enrollStudent).toHaveBeenCalledWith('class1', 'student-new');
    expect(result).toMatchObject({ studentId: 'student-new', displayName: 'Alex', gradeLevel: CLASSROOM.gradeLevel });
    expect(result.loginEmail).toMatch(/^roster-[0-9a-f]+@cognimesh\.local$/);
    expect(result.temporaryPassword).toHaveLength(10);
  });

  it('rejects a teacher who does not own the classroom (IDOR)', async () => {
    const repo = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-b') });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.provisionStudent('user-teacher-b', 'class1', { displayName: 'Alex' })
    ).rejects.toMatchObject({ statusCode: 403, message: 'You do not own this classroom' });
  });

  it('404s for a classroom that does not exist', async () => {
    const repo = makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      findClassroomById: vi.fn().mockResolvedValue(null),
    });
    const service = new ClassroomService(repo, makeAuthService());

    await expect(
      service.provisionStudent('user-teacher-a', 'missing-class', { displayName: 'Alex' })
    ).rejects.toMatchObject({ statusCode: 404, message: 'classroom not found: missing-class' });
  });
});

describe('ClassroomService.getClassroomProgress', () => {
  const NOW = new Date('2026-10-23T12:00:00Z');
  const daysAgo = (d: number) => new Date(NOW.getTime() - d * 24 * 60 * 60 * 1000);
  const row = (over: Record<string, unknown>) => ({
    studentId: 's', displayName: 'Kid', xpTotal: 0, skillsPracticed: 0, skillsMastered: 0,
    totalAttempts: 0, totalCorrect: 0, lastActiveAt: null, ...over,
  });
  const ownerRepo = (rows: unknown[] = []) =>
    makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      getClassroomStudentProgress: vi.fn().mockResolvedValue(rows),
    } as Partial<ClassroomRepository>);
  const teacherA = { sub: 'user-teacher-a', role: 'teacher' as const };

  it('allows the owning teacher and an admin', async () => {
    await expect(new ClassroomService(ownerRepo(), makeAuthService()).getClassroomProgress('class1', teacherA, NOW))
      .resolves.toMatchObject({ classroomId: 'class1' });
    await expect(new ClassroomService(ownerRepo(), makeAuthService()).getClassroomProgress('class1', { sub: 'u-admin', role: 'admin' }, NOW))
      .resolves.toMatchObject({ classroomId: 'class1' });
  });

  it('rejects another teacher, an enrolled student, and a parent with 403', async () => {
    const otherTeacher = makeRepo({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-b') });
    await expect(new ClassroomService(otherTeacher, makeAuthService()).getClassroomProgress('class1', { sub: 'u-b', role: 'teacher' }, NOW))
      .rejects.toMatchObject({ statusCode: 403 });

    const enrolled = makeRepo({ isStudentEnrolled: vi.fn().mockResolvedValue(true) });
    await expect(new ClassroomService(enrolled, makeAuthService()).getClassroomProgress('class1', { sub: 'u-s', role: 'student', studentId: 'student-1' }, NOW))
      .rejects.toMatchObject({ statusCode: 403 });

    await expect(new ClassroomService(makeRepo(), makeAuthService()).getClassroomProgress('class1', { sub: 'u-p', role: 'parent' }, NOW))
      .rejects.toMatchObject({ statusCode: 403 });
  });

  it('returns 404 for a classroom that does not exist', async () => {
    const repo = makeRepo({ findClassroomById: vi.fn().mockResolvedValue(null) });
    await expect(new ClassroomService(repo, makeAuthService()).getClassroomProgress('nope', teacherA, NOW))
      .rejects.toMatchObject({ statusCode: 404 });
  });

  it('flags not_started, struggling and inactive students, and leaves on-track students unflagged', async () => {
    const repo = ownerRepo([
      row({ studentId: 'new', totalAttempts: 0, lastActiveAt: daysAgo(1) }),
      row({ studentId: 'low', totalAttempts: 10, totalCorrect: 5, lastActiveAt: daysAgo(1) }),
      row({ studentId: 'few', totalAttempts: 9, totalCorrect: 1, lastActiveAt: daysAgo(1) }),
      row({ studentId: 'away', totalAttempts: 20, totalCorrect: 18, lastActiveAt: daysAgo(8) }),
      row({ studentId: 'good', totalAttempts: 20, totalCorrect: 12, lastActiveAt: daysAgo(6) }),
    ]);
    const { students } = await new ClassroomService(repo, makeAuthService()).getClassroomProgress('class1', teacherA, NOW);
    expect(Object.fromEntries(students.map((s) => [s.studentId, s.attention]))).toEqual({
      new: 'not_started', low: 'struggling', few: null, away: 'inactive', good: null,
    });
  });

  it('computes per-student and class accuracy as whole percents, null with no attempts', async () => {
    const repo = ownerRepo([
      row({ studentId: 'a', totalAttempts: 3, totalCorrect: 2, skillsMastered: 1, lastActiveAt: daysAgo(0) }),
      row({ studentId: 'b', totalAttempts: 0, totalCorrect: 0, skillsMastered: 0, lastActiveAt: null }),
      row({ studentId: 'c', totalAttempts: 1, totalCorrect: 1, skillsMastered: 2, lastActiveAt: daysAgo(10) }),
    ]);
    const progress = await new ClassroomService(repo, makeAuthService()).getClassroomProgress('class1', teacherA, NOW);
    expect(progress.students.map((s) => s.accuracy)).toEqual([67, null, 100]);
    expect(progress.students[1]!.lastActiveAt).toBeNull();
    expect(progress.summary).toEqual({ students: 3, activeThisWeek: 1, accuracy: 75, skillsMastered: 3 });
  });

  it('returns an empty summary for a classroom with no students', async () => {
    const progress = await new ClassroomService(ownerRepo([]), makeAuthService()).getClassroomProgress('class1', teacherA, NOW);
    expect(progress).toEqual({
      classroomId: 'class1',
      summary: { students: 0, activeThisWeek: 0, accuracy: null, skillsMastered: 0 },
      students: [],
    });
  });
});

describe('ClassroomService — picture login (teacher side)', () => {
  const owner = (overrides: Record<string, unknown> = {}) =>
    makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      setLoginCode: vi.fn().mockResolvedValue(undefined),
      setPicturePassword: vi.fn().mockResolvedValue(undefined),
      isStudentEnrolled: vi.fn().mockResolvedValue(true),
      findLoginCreatedBy: vi.fn().mockResolvedValue({ userId: 'user-kid', loginEmail: 'roster-a@cognimesh.local', displayName: 'Ava' }),
      ...overrides,
    } as Partial<ClassroomRepository>);

  it('rotates the class code with the no-look-alike alphabet', async () => {
    const repo = owner();
    const { loginCode } = await new ClassroomService(repo, makeAuthService()).rotateLoginCode('class1', 'user-a');
    expect(loginCode).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
    expect(repo.setLoginCode).toHaveBeenCalledWith('class1', loginCode);
  });

  it('retries with a new code when one collides with another class', async () => {
    const setLoginCode = vi.fn()
      .mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: '23505' }))
      .mockResolvedValueOnce(undefined);
    const repo = owner({ setLoginCode });
    await new ClassroomService(repo, makeAuthService()).rotateLoginCode('class1', 'user-a');
    expect(setLoginCode).toHaveBeenCalledTimes(2);
    expect(setLoginCode.mock.calls[0]![1]).not.toBe(setLoginCode.mock.calls[1]![1]);
  });

  it('does not swallow non-collision database errors', async () => {
    const repo = owner({ setLoginCode: vi.fn().mockRejectedValue(new Error('db down')) });
    await expect(new ClassroomService(repo, makeAuthService()).rotateLoginCode('class1', 'user-a')).rejects.toThrow('db down');
  });

  it('only the owning teacher can rotate, disable, or reset pictures', async () => {
    const repo = owner({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-b') });
    const service = new ClassroomService(repo, makeAuthService());
    await expect(service.rotateLoginCode('class1', 'user-b')).rejects.toMatchObject({ statusCode: 403 });
    await expect(service.disableLoginCode('class1', 'user-b')).rejects.toMatchObject({ statusCode: 403 });
    await expect(service.resetPicturePassword('class1', 'student-1', 'user-b')).rejects.toMatchObject({ statusCode: 403 });
    expect(repo.setLoginCode).not.toHaveBeenCalled();
    expect(repo.setPicturePassword).not.toHaveBeenCalled();
  });

  it('resets pictures only for a student enrolled in that class, returning them once', async () => {
    const repo = owner();
    const result = await new ClassroomService(repo, makeAuthService()).resetPicturePassword('class1', 'student-1', 'user-a');
    expect(result.studentId).toBe('student-1');
    expect(result.pictures).toHaveLength(2);
    expect(result.pictures[0]!.id).not.toBe(result.pictures[1]!.id);
    const [, hash] = vi.mocked(repo.setPicturePassword).mock.calls[0]!;
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(hash).not.toContain(result.pictures[0]!.id);

    const notEnrolled = owner({ isStudentEnrolled: vi.fn().mockResolvedValue(false) });
    await expect(new ClassroomService(notEnrolled, makeAuthService()).resetPicturePassword('class1', 'student-x', 'user-a'))
      .rejects.toMatchObject({ statusCode: 404 });
    expect(notEnrolled.setPicturePassword).not.toHaveBeenCalled();
  });
});

describe('ClassroomService — only the teacher who made a login can reset it', () => {
  const LOGIN = { userId: 'user-kid', loginEmail: 'roster-abc@cognimesh.local', displayName: 'Ava' };
  const owner = (overrides: Record<string, unknown> = {}) =>
    makeRepo({
      findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-a'),
      isStudentEnrolled: vi.fn().mockResolvedValue(true),
      findLoginCreatedBy: vi.fn().mockResolvedValue(LOGIN),
      setPicturePassword: vi.fn().mockResolvedValue(undefined),
      ...overrides,
    } as Partial<ClassroomRepository>);
  const auth = () => makeAuthService({ replacePassword: vi.fn().mockResolvedValue(undefined) } as Partial<AuthService>);

  it("sets a new password, checked against the class's own teacher, and returns it once", async () => {
    const repo = owner();
    const authService = auth();
    const result = await new ClassroomService(repo, authService).resetStudentPassword('class1', 'student-1', 'user-a');
    expect(result).toMatchObject({ studentId: 'student-1', displayName: 'Ava', loginEmail: LOGIN.loginEmail });
    expect(result.temporaryPassword).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{10}$/);
    expect(repo.findLoginCreatedBy).toHaveBeenCalledWith('student-1', CLASSROOM.teacherId);
    expect(authService.replacePassword).toHaveBeenCalledWith('user-kid', result.temporaryPassword);
  });

  it('refuses a teacher who does not own the class', async () => {
    const authService = auth();
    const repo = owner({ findTeacherIdByUserId: vi.fn().mockResolvedValue('teacher-b') });
    await expect(new ClassroomService(repo, authService).resetStudentPassword('class1', 'student-1', 'user-b'))
      .rejects.toMatchObject({ statusCode: 403 });
    expect(authService.replacePassword).not.toHaveBeenCalled();
  });

  it('404s for a student who is not in the class', async () => {
    const authService = auth();
    const repo = owner({ isStudentEnrolled: vi.fn().mockResolvedValue(false) });
    await expect(new ClassroomService(repo, authService).resetStudentPassword('class1', 'student-x', 'user-a'))
      .rejects.toMatchObject({ statusCode: 404 });
    expect(repo.findLoginCreatedBy).not.toHaveBeenCalled();
    expect(authService.replacePassword).not.toHaveBeenCalled();
  });

  it("refuses the password and the pictures for a login another teacher or a parent made, even though the student is in this teacher's class", async () => {
    const authService = auth();
    const repo = owner({ findLoginCreatedBy: vi.fn().mockResolvedValue(null) });
    const service = new ClassroomService(repo, authService);
    await expect(service.resetStudentPassword('class1', 'student-1', 'user-a')).rejects.toMatchObject({ statusCode: 403 });
    await expect(service.resetPicturePassword('class1', 'student-1', 'user-a')).rejects.toMatchObject({ statusCode: 403 });
    expect(authService.replacePassword).not.toHaveBeenCalled();
    expect(repo.setPicturePassword).not.toHaveBeenCalled();
  });
});
