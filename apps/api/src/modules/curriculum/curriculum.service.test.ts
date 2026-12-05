import { describe, expect, it, vi } from 'vitest';
import type { Db } from 'mongodb';
import { CurriculumService } from './curriculum.service.js';
import type { CurriculumRepository } from './curriculum.repository.js';

// Real family skill IDs from the families module — skillHasFamilies checks against these.
const FAMILY_SKILL_IDS = ['math-3-unknown-factor', 'math-3-multiplication-meaning', 'math-3-division-meaning'];

describe('CurriculumService.getSkillTree', () => {
  it('returns skill tree with mastery and unlock data', async () => {
    const skills = [
      { id: 's1', name: 'Skill 1', prerequisiteSkillIds: [] },
      { id: 's2', name: 'Skill 2', prerequisiteSkillIds: ['s1'] },
    ];
    const masteryRecords = [
      { skillId: 's1', meshScore: 85, totalAttempts: 10, totalCorrect: 9, lastPracticedAt: new Date(), masteredAt: new Date() },
    ];
    const unlockedIds = ['s1', 's2'];

    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      computeUnlockedSkills: vi.fn().mockResolvedValue(unlockedIds),
      findMasteryForStudent: vi.fn().mockResolvedValue(masteryRecords),
    } as unknown as CurriculumRepository;

    const result = await new CurriculumService(repo, null as unknown as Db).getSkillTree(
      'student-1',
      'math',
      '3'
    );

    expect(result.subject).toBe('math');
    expect(result.gradeLevel).toBe('3');
    expect(result.nodes).toHaveLength(2);
    expect(result.nodes[0]!.skill.id).toBe('s1');
    expect(result.nodes[0]!.mastery).toEqual({ ...masteryRecords[0], isUnlocked: true });
    expect(result.nodes[0]!.isUnlocked).toBe(true);
    expect(result.nodes[1]!.mastery).toBeNull();
    expect(result.nodes[1]!.isUnlocked).toBe(true);
  });

  it('marks skill locked when not in unlocked set', async () => {
    const skills = [{ id: 's1', name: 'Skill 1', prerequisiteSkillIds: [] }];
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      computeUnlockedSkills: vi.fn().mockResolvedValue([]),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
    } as unknown as CurriculumRepository;

    const result = await new CurriculumService(repo, null as unknown as Db).getSkillTree(
      'student-1',
      'math',
      '3'
    );

    expect(result.nodes[0]!.isUnlocked).toBe(false);
    expect(result.nodes[0]!.mastery).toBeNull();
  });

  it('includes prerequisite details with fallback for missing prereq skill', async () => {
    const skills = [{ id: 's1', name: 'Skill 1', prerequisiteSkillIds: ['missing-skill'] }];
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      computeUnlockedSkills: vi.fn().mockResolvedValue(['s1']),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
    } as unknown as CurriculumRepository;

    const result = await new CurriculumService(repo, null as unknown as Db).getSkillTree(
      'student-1',
      'math',
      '3'
    );

    const prereqs = result.nodes[0]!.prerequisites;
    expect(prereqs).toHaveLength(1);
    expect(prereqs[0]!).toEqual({
      skillId: 'missing-skill',
      skillName: 'missing-skill',
      meshScore: 0,
      requiredScore: 70,
    });
  });

  it('includes prerequisite mastery when prereq is mastered', async () => {
    const skills = [
      { id: 's1', name: 'Skill 1', prerequisiteSkillIds: [] },
      { id: 's2', name: 'Skill 2', prerequisiteSkillIds: ['s1'] },
    ];
    const masteryRecords = [
      { skillId: 's1', meshScore: 90, totalAttempts: 12, totalCorrect: 11, lastPracticedAt: new Date(), masteredAt: new Date() },
    ];
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      computeUnlockedSkills: vi.fn().mockResolvedValue(['s1', 's2']),
      findMasteryForStudent: vi.fn().mockResolvedValue(masteryRecords),
    } as unknown as CurriculumRepository;

    const result = await new CurriculumService(repo, null as unknown as Db).getSkillTree(
      'student-1',
      'math',
      '3'
    );

    const prereqs = result.nodes[1]!.prerequisites;
    expect(prereqs[0]!).toEqual({
      skillId: 's1',
      skillName: 'Skill 1',
      meshScore: 90,
      requiredScore: 70,
    });
  });

  it('handles empty skill set for subject/grade', async () => {
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue([]),
      computeUnlockedSkills: vi.fn().mockResolvedValue([]),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
    } as unknown as CurriculumRepository;

    const result = await new CurriculumService(repo, null as unknown as Db).getSkillTree(
      'student-1',
      'science',
      '1'
    );

    expect(result.subject).toBe('science');
    expect(result.gradeLevel).toBe('1');
    expect(result.nodes).toEqual([]);
  });
});

describe('CurriculumService.getRecommendedSkills', () => {
  it('recommends skills backed by stored questions or runtime families, and drops the rest', async () => {
    // math-3-area has no family → checked against MongoDB
    // math-3-unknown-factor has a family → included automatically
    // math-3-empty has no family and no mongo questions → filtered out
    const skills = ['math-3-area', 'math-3-unknown-factor', 'math-3-empty'].map((id) => ({ id, name: id }));
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
      computeUnlockedSkills: vi.fn().mockResolvedValue(skills.map((s) => s.id)),
    } as unknown as CurriculumRepository;
    // Only math-3-area has stored questions in MongoDB
    const distinct = vi.fn().mockResolvedValue(['math-3-area']);
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    const result = await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');

    // math-3-area (has mongo question), math-3-unknown-factor (has family)
    // math-3-empty (no family, no mongo question) → filtered out
    expect(result.map((r) => r.skillId).sort()).toEqual(['math-3-area', 'math-3-unknown-factor']);
  });

  it('recommends new skills (priority 1) first, then in-progress (priority 2)', async () => {
    const skills = [
      { id: FAMILY_SKILL_IDS[0], name: 'New Skill 1', prerequisiteSkillIds: [] },
      { id: FAMILY_SKILL_IDS[1], name: 'In Progress', prerequisiteSkillIds: [] },
    ];
    const masteryRecords = [
      { skillId: FAMILY_SKILL_IDS[1], meshScore: 45, totalAttempts: 5, totalCorrect: 2, lastPracticedAt: new Date() },
    ];

    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue(masteryRecords),
      computeUnlockedSkills: vi.fn().mockResolvedValue(skills.map((s) => s.id)),
    } as unknown as CurriculumRepository;

    const distinct = vi.fn().mockResolvedValue([]);
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    const result = await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');

    expect(result).toHaveLength(2);
    expect(result[0]!.reason).toBe('new_skill');
    expect(result[0]!.skillId).toBe(FAMILY_SKILL_IDS[0]);
    expect(result[1]!.reason).toBe('in_progress');
    expect(result[1]!.meshScore).toBe(45);
  });

  it('recommends review due skills when mastered and last practiced > 14 days ago', async () => {
    const fourteenDaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
    const skills = [{ id: FAMILY_SKILL_IDS[0], name: 'Review Skill', prerequisiteSkillIds: [] }];
    const masteryRecords = [
      { skillId: FAMILY_SKILL_IDS[0], meshScore: 95, totalAttempts: 20, totalCorrect: 19, lastPracticedAt: fourteenDaysAgo, masteredAt: fourteenDaysAgo },
    ];

    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue(masteryRecords),
      computeUnlockedSkills: vi.fn().mockResolvedValue([FAMILY_SKILL_IDS[0]]),
    } as unknown as CurriculumRepository;

    const distinct = vi.fn().mockResolvedValue([FAMILY_SKILL_IDS[0]]);
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    const result = await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');

    expect(result).toHaveLength(1);
    expect(result[0]!.reason).toBe('review_due');
    expect(result[0]!.meshScore).toBe(95);
  });

  it('skips mastered skills recently practiced', async () => {
    const skills = [{ id: FAMILY_SKILL_IDS[0], name: 'Recent Skill', prerequisiteSkillIds: [] }];
    const masteryRecords = [
      { skillId: FAMILY_SKILL_IDS[0], meshScore: 90, totalAttempts: 15, totalCorrect: 14, lastPracticedAt: new Date() },
    ];

    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue(masteryRecords),
      computeUnlockedSkills: vi.fn().mockResolvedValue([FAMILY_SKILL_IDS[0]]),
    } as unknown as CurriculumRepository;

    const distinct = vi.fn().mockResolvedValue([FAMILY_SKILL_IDS[0]]);
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    const result = await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');

    // Mastered and recently practiced — should not be recommended
    expect(result).toHaveLength(0);
  });

  it('skips locked skills (not in unlocked set)', async () => {
    const skills = [
      { id: 'locked-1', name: 'Locked Skill', prerequisiteSkillIds: [] },
      { id: FAMILY_SKILL_IDS[0], name: 'Unlocked Skill', prerequisiteSkillIds: [] },
    ];
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
      computeUnlockedSkills: vi.fn().mockResolvedValue([FAMILY_SKILL_IDS[0]]),
    } as unknown as CurriculumRepository;

    const distinct = vi.fn().mockResolvedValue(['locked-1', FAMILY_SKILL_IDS[0]]);
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    const result = await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');

    expect(result.map((r) => r.skillId)).toEqual([FAMILY_SKILL_IDS[0]]);
  });

  it('respects the limit parameter', async () => {
    const skills = FAMILY_SKILL_IDS.map((id) => ({ id, name: id }));
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
      computeUnlockedSkills: vi.fn().mockResolvedValue(skills.map((s) => s.id)),
    } as unknown as CurriculumRepository;

    const distinct = vi.fn().mockResolvedValue(skills.map((s) => s.id));
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    const result = await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3', 2);

    expect(result).toHaveLength(2);
  });

  it('filters out skills with no questions (not in families, not in mongo)', async () => {
    const skills = [
      { id: FAMILY_SKILL_IDS[0], name: 'Has Family', prerequisiteSkillIds: [] },
      { id: 'no-questions', name: 'No Questions', prerequisiteSkillIds: [] },
    ];
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
      computeUnlockedSkills: vi.fn().mockResolvedValue([FAMILY_SKILL_IDS[0], 'no-questions']),
    } as unknown as CurriculumRepository;

    // 'no-questions' has no family, and mongo returns empty for it
    const distinct = vi.fn().mockResolvedValue([]);
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    const result = await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');

    // FAMILY_SKILL_IDS[0] is included (has family), 'no-questions' filtered out
    expect(result.map((r) => r.skillId)).toEqual([FAMILY_SKILL_IDS[0]]);
  });

  it('queries MongoDB for skills without families to check stored questions', async () => {
    const skills = [
      { id: 'stored-1', name: 'Stored Skill', prerequisiteSkillIds: [] },
    ];
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
      computeUnlockedSkills: vi.fn().mockResolvedValue(['stored-1']),
    } as unknown as CurriculumRepository;

    const distinct = vi.fn().mockResolvedValue(['stored-1']);
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');

    expect(distinct).toHaveBeenCalledWith('skillId', {
      status: 'active',
      skillId: { $in: ['stored-1'] },
    });
  });

  it('skips MongoDB query when all candidates have families', async () => {
    const skills = FAMILY_SKILL_IDS.map((id) => ({ id, name: id, prerequisiteSkillIds: [] }));
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
      computeUnlockedSkills: vi.fn().mockResolvedValue(FAMILY_SKILL_IDS),
    } as unknown as CurriculumRepository;

    const distinct = vi.fn();
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');

    // All candidates have families, so MongoDB distinct should not be called
    expect(distinct).not.toHaveBeenCalled();
  });

  it('sorts by priority then mesh score within same priority', async () => {
    const skills = [
      { id: FAMILY_SKILL_IDS[0], name: 'New High', prerequisiteSkillIds: [] },
      { id: FAMILY_SKILL_IDS[1], name: 'New Low', prerequisiteSkillIds: [] },
      { id: FAMILY_SKILL_IDS[2], name: 'Progress Low', prerequisiteSkillIds: [] },
    ];
    const masteryRecords = [
      { skillId: FAMILY_SKILL_IDS[2], meshScore: 20, totalAttempts: 3, totalCorrect: 1, lastPracticedAt: new Date() },
    ];

    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue(masteryRecords),
      computeUnlockedSkills: vi.fn().mockResolvedValue(FAMILY_SKILL_IDS.slice(0, 3)),
    } as unknown as CurriculumRepository;

    const distinct = vi.fn().mockResolvedValue(FAMILY_SKILL_IDS.slice(0, 3));
    const mongo = { collection: vi.fn().mockReturnValue({ distinct }) } as unknown as Db;

    const result = await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');

    // Priority 1 (new_skill) comes before priority 2 (in_progress)
    expect(result.map((r) => r.skillId)).toEqual([
      FAMILY_SKILL_IDS[0],
      FAMILY_SKILL_IDS[1],
      FAMILY_SKILL_IDS[2],
    ]);
  });

  it('handles all skills locked — returns empty', async () => {
    const skills = [{ id: 's1', name: 'Skill 1', prerequisiteSkillIds: [] }];
    const repo = {
      findSkillsBySubjectAndGrade: vi.fn().mockResolvedValue(skills),
      findMasteryForStudent: vi.fn().mockResolvedValue([]),
      computeUnlockedSkills: vi.fn().mockResolvedValue([]),
    } as unknown as CurriculumRepository;
    const mongo = { collection: vi.fn().mockReturnValue({}) } as unknown as Db;

    const result = await new CurriculumService(repo, mongo).getRecommendedSkills('student-1', 'math', '3');
    expect(result).toEqual([]);
  });
});
