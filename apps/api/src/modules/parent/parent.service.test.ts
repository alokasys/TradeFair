/**
 * parent.service.test.ts — Unit tests for ParentService with mocked dependencies.
 */
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { ParentService } from './parent.service.js';
import type { AuthRepository } from '../auth/auth.repository.js';
import type { CurriculumRepository } from '../curriculum/curriculum.repository.js';
import type { GamificationService } from '../gamification/gamification.service.js';
import { Errors } from '../../middleware/error-handler.js';

vi.mock('../../lib/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

describe('ParentService', () => {
  let mockAuthRepo: {
    findChildrenByParentUserId: Mock;
    findParentIdByUserId: Mock;
    findStudentById: Mock;
    linkStudentToParent: Mock;
    logCoppaEvent: Mock;
  };
  let mockCurriculumRepo: { findAllMasteryForStudent: Mock };
  let mockGamificationService: { getStudentStats: Mock };
  let service: ParentService;

  beforeEach(() => {
    mockAuthRepo = {
      findChildrenByParentUserId: vi.fn(),
      findParentIdByUserId: vi.fn(),
      findStudentById: vi.fn(),
      linkStudentToParent: vi.fn(),
      logCoppaEvent: vi.fn(),
    };

    mockCurriculumRepo = {
      findAllMasteryForStudent: vi.fn(),
    };

    mockGamificationService = {
      getStudentStats: vi.fn(),
    };

    service = new ParentService(
      mockAuthRepo as unknown as AuthRepository,
      mockCurriculumRepo as unknown as CurriculumRepository,
      mockGamificationService as unknown as GamificationService,
    );
  });

  describe('getChildren', () => {
    it('should return children for a parent', async () => {
      const children = [
        { id: 's1', displayName: 'Alice', gradeLevel: '3', xpTotal: 100 },
        { id: 's2', displayName: 'Bob', gradeLevel: '4', xpTotal: 50 },
      ];
      mockAuthRepo.findChildrenByParentUserId.mockResolvedValue(children);

      const result = await service.getChildren('parent-1');
      expect(result).toEqual(children);
      expect(mockAuthRepo.findChildrenByParentUserId).toHaveBeenCalledWith('parent-1');
    });

    it('should return empty array when no children', async () => {
      mockAuthRepo.findChildrenByParentUserId.mockResolvedValue([]);

      const result = await service.getChildren('parent-1');
      expect(result).toEqual([]);
    });
  });

  describe('linkChild', () => {
    it('should link a child to a parent', async () => {
      mockAuthRepo.findParentIdByUserId.mockResolvedValue('parent-id-1');
      mockAuthRepo.findStudentById.mockResolvedValue({
        id: 's1',
        displayName: 'Alice',
        gradeLevel: '3',
        parentId: null,
      });
      mockAuthRepo.linkStudentToParent.mockResolvedValue(undefined);
      mockAuthRepo.logCoppaEvent.mockResolvedValue(undefined);

      await service.linkChild('parent-user-1', 's1', { ipAddress: '127.0.0.1' });

      expect(mockAuthRepo.linkStudentToParent).toHaveBeenCalledWith('parent-id-1', 's1');
      expect(mockAuthRepo.logCoppaEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          parentId: 'parent-id-1',
          studentId: 's1',
          eventType: 'consent_given',
          ipAddress: '127.0.0.1',
        })
      );
    });

    it('should throw badRequest when parent profile not found', async () => {
      mockAuthRepo.findParentIdByUserId.mockResolvedValue(null);
      mockAuthRepo.findStudentById.mockResolvedValue({
        id: 's1',
        displayName: 'Alice',
        gradeLevel: '3',
        parentId: null,
      });

      await expect(
        service.linkChild('parent-user-1', 's1', { ipAddress: '127.0.0.1' })
      ).rejects.toThrow(Errors.badRequest('Parent profile not found'));
    });

    it('should throw notFound when student does not exist', async () => {
      mockAuthRepo.findParentIdByUserId.mockResolvedValue('parent-id-1');
      mockAuthRepo.findStudentById.mockResolvedValue(null);

      await expect(
        service.linkChild('parent-user-1', 's1', { ipAddress: '127.0.0.1' })
      ).rejects.toThrow(Errors.notFound('student', 's1'));
    });

    it('should throw conflict when student already has a parent', async () => {
      mockAuthRepo.findParentIdByUserId.mockResolvedValue('parent-id-1');
      mockAuthRepo.findStudentById.mockResolvedValue({
        id: 's1',
        displayName: 'Alice',
        gradeLevel: '3',
        parentId: 'other-parent-id',
      });

      await expect(
        service.linkChild('parent-user-1', 's1', { ipAddress: '127.0.0.1' })
      ).rejects.toThrow(Errors.conflict('This student is already linked to a parent'));
    });

    it('should include userAgent when provided', async () => {
      mockAuthRepo.findParentIdByUserId.mockResolvedValue('parent-id-1');
      mockAuthRepo.findStudentById.mockResolvedValue({
        id: 's1',
        displayName: 'Alice',
        gradeLevel: '3',
        parentId: null,
      });
      mockAuthRepo.linkStudentToParent.mockResolvedValue(undefined);
      mockAuthRepo.logCoppaEvent.mockResolvedValue(undefined);

      await service.linkChild('parent-user-1', 's1', {
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0',
      });

      expect(mockAuthRepo.logCoppaEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          userAgent: 'Mozilla/5.0',
        })
      );
    });
  });

  describe('getChildProgress', () => {
    it('should return child progress with stats and mastery', async () => {
      const child = { id: 's1', displayName: 'Alice', gradeLevel: '3', xpTotal: 100 };
      mockAuthRepo.findChildrenByParentUserId.mockResolvedValue([child]);
      mockGamificationService.getStudentStats.mockResolvedValue({
        xpTotal: 100,
        skillsMastered: 5,
        sessionsCompleted: 10,
        streakDays: 3,
      });
      mockCurriculumRepo.findAllMasteryForStudent.mockResolvedValue([
        { skillId: 'skill-1', meshScore: 85, lastPracticedAt: new Date() },
      ]);

      const result = await service.getChildProgress('parent-user-1', 's1');

      expect(result.student).toEqual(child);
      expect(result.stats.xpTotal).toBe(100);
      expect(result.skillMastery).toHaveLength(1);
    });

    it('should throw forbidden when parent cannot access student', async () => {
      mockAuthRepo.findChildrenByParentUserId.mockResolvedValue([
        { id: 's1', displayName: 'Alice', gradeLevel: '3', xpTotal: 100 },
      ]);

      await expect(
        service.getChildProgress('parent-user-1', 's2')
      ).rejects.toThrow(Errors.forbidden('You do not have access to this student'));
    });

    it('should throw forbidden when parent has no children', async () => {
      mockAuthRepo.findChildrenByParentUserId.mockResolvedValue([]);

      await expect(
        service.getChildProgress('parent-user-1', 's1')
      ).rejects.toThrow(Errors.forbidden('You do not have access to this student'));
    });
  });
});
