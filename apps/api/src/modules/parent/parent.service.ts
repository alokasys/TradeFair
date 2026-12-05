import type { SkillMastery } from '@cognimesh/shared-types';
import { Errors } from '../../middleware/error-handler.js';
import type { AuthRepository } from '../auth/auth.repository.js';
import type { CurriculumRepository } from '../curriculum/curriculum.repository.js';
import type { GamificationService } from '../gamification/gamification.service.js';

interface ChildProgress {
  student: { id: string; displayName: string; gradeLevel: string; xpTotal: number };
  stats: { xpTotal: number; skillsMastered: number; sessionsCompleted: number; streakDays: number };
  skillMastery: SkillMastery[];
}

export class ParentService {
  constructor(
    private readonly authRepo: AuthRepository,
    private readonly curriculumRepo: CurriculumRepository,
    private readonly gamificationService: GamificationService,
  ) {}

  async getChildren(parentUserId: string): Promise<Array<{ id: string; displayName: string; gradeLevel: string; xpTotal: number }>> {
    return this.authRepo.findChildrenByParentUserId(parentUserId);
  }

  async linkChild(parentUserId: string, studentId: string, meta: { ipAddress: string; userAgent?: string }): Promise<void> {
    const parentId = await this.authRepo.findParentIdByUserId(parentUserId);
    if (!parentId) {
      throw Errors.badRequest('Parent profile not found');
    }

    // Verify student exists and has no parent
    const student = await this.authRepo.findStudentById(studentId);
    if (!student) {
      throw Errors.notFound('student', studentId);
    }
    if (student.parentId) {
      throw Errors.conflict('This student is already linked to a parent');
    }

    await this.authRepo.linkStudentToParent(parentId, studentId);

    // Log COPPA consent event for the linked child
    const logParams: { parentId: string; studentId: string; eventType: string; ipAddress: string; userAgent?: string } = {
      parentId,
      studentId,
      eventType: 'consent_given',
      ipAddress: meta.ipAddress,
    };
    if (meta.userAgent) logParams.userAgent = meta.userAgent;
    await this.authRepo.logCoppaEvent(logParams);
  }

  async getChildProgress(parentUserId: string, studentId: string): Promise<ChildProgress> {
    // Verify parent-child relationship
    const children = await this.authRepo.findChildrenByParentUserId(parentUserId);
    const child = children.find((c) => c.id === studentId);
    if (!child) {
      throw Errors.forbidden('You do not have access to this student');
    }

    // Get gamification stats
    const stats = await this.gamificationService.getStudentStats(studentId);

    // Get all skill mastery records for this student
    const skillMastery = await this.curriculumRepo.findAllMasteryForStudent(studentId);

    return {
      student: child,
      stats,
      skillMastery,
    };
  }
}
