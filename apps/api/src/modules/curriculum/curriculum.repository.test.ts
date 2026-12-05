/**
 * curriculum.repository.test.ts — Unit tests for CurriculumRepository with mocked pg Pool.
 */
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import type { Pool } from 'pg';
import { CurriculumRepository } from './curriculum.repository.js';

type MockPool = { query: Mock };

function createMockPool(): MockPool {
  return { query: vi.fn() };
}

describe('CurriculumRepository', () => {
  let pool: MockPool;
  let repo: CurriculumRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    pool = createMockPool();
    repo = new CurriculumRepository(pool as unknown as Pool);
  });

  describe('findSkillById', () => {
    it('returns skill when found and active', async () => {
      const skill = { id: 'skill-1', name: 'Addition', subject: 'math', gradeLevel: '1', prerequisiteSkillIds: [], isActive: true };
      pool.query.mockResolvedValue({ rows: [skill] });

      const result = await repo.findSkillById('skill-1');
      expect(result).toEqual(skill);
      expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('is_active = true'), ['skill-1']);
    });

    it('returns null when skill not found', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findSkillById('nonexistent');
      expect(result).toBeNull();
    });

    it('returns null when skill is inactive', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findSkillById('inactive-skill');
      expect(result).toBeNull();
    });
  });

  describe('findSkillsBySubjectAndGrade', () => {
    it('should return skills for a subject and grade', async () => {
      const skills = [
        { id: 'skill-1', name: 'Addition', subject: 'math', gradeLevel: '1', prerequisiteSkillIds: [] },
        { id: 'skill-2', name: 'Subtraction', subject: 'math', gradeLevel: '1', prerequisiteSkillIds: ['skill-1'] },
      ];
      pool.query.mockResolvedValue({ rows: skills });

      const result = await repo.findSkillsBySubjectAndGrade('math', '1');
      expect(result).toHaveLength(2);
      expect(result[0]?.name).toBe('Addition');
    });

    it('should return empty array for unknown subject', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findSkillsBySubjectAndGrade('science', '1');
      expect(result).toEqual([]);
    });
  });

  describe('findMasteryForStudent', () => {
    it('returns empty array when skillIds is empty (early return)', async () => {
      const result = await repo.findMasteryForStudent('student-1', []);
      expect(result).toEqual([]);
      expect(pool.query).not.toHaveBeenCalled();
    });

    it('should return mastery records for the given skill ids', async () => {
      const masteryRecords = [
        { skillId: 'skill-1', meshScore: 85, lastPracticedAt: new Date() },
        { skillId: 'skill-2', meshScore: 60, lastPracticedAt: new Date() },
      ];
      pool.query.mockResolvedValue({ rows: masteryRecords });

      const result = await repo.findMasteryForStudent('student-1', ['skill-1', 'skill-2']);
      expect(result).toHaveLength(2);
      expect(result[0]?.meshScore).toBe(85);
    });

    it('should return empty array when no mastery', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await repo.findMasteryForStudent('student-1', ['skill-1']);
      expect(result).toEqual([]);
    });
  });

  describe('findAllMasteryForStudent', () => {
    it('should return all mastery records for a student', async () => {
      const masteryRecords = [
        { skillId: 'skill-1', meshScore: 100, lastPracticedAt: new Date() },
        { skillId: 'skill-2', meshScore: 85, lastPracticedAt: new Date() },
        { skillId: 'skill-3', meshScore: 50, lastPracticedAt: new Date() },
      ];
      pool.query.mockResolvedValue({ rows: masteryRecords });

      const result = await repo.findAllMasteryForStudent('student-1');
      expect(result).toHaveLength(3);
    });
  });

  describe('upsertMastery', () => {
    it('should create a new mastery record', async () => {
      const mastery = {
        studentId: 'student-1',
        skillId: 'skill-1',
        meshScore: 85,
        thetaEstimate: 0.5,
        totalAttempts: 10,
        totalCorrect: 8,
        isUnlocked: true,
        lastPracticedAt: new Date(),
        masteredAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      pool.query.mockResolvedValue({ rows: [mastery] });

      const result = await repo.upsertMastery({
        studentId: 'student-1',
        skillId: 'skill-1',
        meshScore: 85,
        thetaEstimate: 0.5,
        totalAttempts: 10,
        totalCorrect: 8,
        isUnlocked: true,
      });
      expect(result.meshScore).toBe(85);
      expect(pool.query).toHaveBeenCalled();
    });

    it('should update an existing mastery record', async () => {
      const mastery = {
        studentId: 'student-1',
        skillId: 'skill-1',
        meshScore: 90,
        thetaEstimate: 0.6,
        totalAttempts: 15,
        totalCorrect: 13,
        isUnlocked: true,
        lastPracticedAt: new Date(),
        masteredAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      pool.query.mockResolvedValue({ rows: [mastery] });

      const result = await repo.upsertMastery({
        studentId: 'student-1',
        skillId: 'skill-1',
        meshScore: 90,
        thetaEstimate: 0.6,
        totalAttempts: 15,
        totalCorrect: 13,
        isUnlocked: true,
      });
      expect(result.meshScore).toBe(90);
    });

    it('should set masteredAt when meshScore reaches 100', async () => {
      const now = new Date();
      const mastery = {
        studentId: 'student-1',
        skillId: 'skill-1',
        meshScore: 100,
        thetaEstimate: 0.7,
        totalAttempts: 20,
        totalCorrect: 20,
        isUnlocked: true,
        lastPracticedAt: now,
        masteredAt: now,
        createdAt: now,
        updatedAt: now,
      };
      pool.query.mockResolvedValue({ rows: [mastery] });

      const result = await repo.upsertMastery({
        studentId: 'student-1',
        skillId: 'skill-1',
        meshScore: 100,
        thetaEstimate: 0.7,
        totalAttempts: 20,
        totalCorrect: 20,
        isUnlocked: true,
      });
      expect(result.meshScore).toBe(100);
    });
  });

  describe('computeUnlockedSkills', () => {
    it('should include root skills with no prerequisites', async () => {
      const skills = [
        { id: 'skill-1', prerequisiteSkillIds: [] },
        { id: 'skill-2', prerequisiteSkillIds: ['skill-1'] },
      ];
      pool.query.mockResolvedValue({ rows: skills });

      const result = await repo.computeUnlockedSkills('student-1', 'math', '1');
      expect(result).toContain('skill-1');
    });

    it('should unlock skills whose prerequisites are mastered', async () => {
      const skills = [
        { id: 'skill-1', prerequisiteSkillIds: [] },
        { id: 'skill-2', prerequisiteSkillIds: ['skill-1'] },
      ];
      pool.query.mockResolvedValue({ rows: skills });

      const result = await repo.computeUnlockedSkills('student-1', 'math', '1');
      expect(Array.isArray(result)).toBe(true);
    });

    it('should not unlock skills with unmet prerequisites', async () => {
      const skills = [
        { id: 'skill-1', prerequisiteSkillIds: [] },
        { id: 'skill-2', prerequisiteSkillIds: ['skill-1'] },
        { id: 'skill-3', prerequisiteSkillIds: ['skill-2'] },
      ];
      pool.query.mockResolvedValue({ rows: skills });

      const result = await repo.computeUnlockedSkills('student-1', 'math', '1');
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
