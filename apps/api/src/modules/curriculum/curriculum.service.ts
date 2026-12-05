import type { Db } from 'mongodb';
import type { GradeLevel, SkillTree, SkillTreeNode, Subject } from '@cognimesh/shared-types';
import { skillHasFamilies } from '../../families/families.js';
import type { CurriculumRepository } from './curriculum.repository.js';

export class CurriculumService {
  constructor(
    private readonly repo: CurriculumRepository,
    private readonly mongo: Db
  ) {}

  /**
   * Returns the full skill tree for a subject/grade, with mastery data
   * and unlock status for a specific student.
   */
  async getSkillTree(
    studentId: string,
    subject: Subject,
    gradeLevel: GradeLevel
  ): Promise<SkillTree> {
    const [skills, unlockedSkillIds] = await Promise.all([
      this.repo.findSkillsBySubjectAndGrade(subject, gradeLevel),
      this.repo.computeUnlockedSkills(studentId, subject, gradeLevel),
    ]);

    const skillIds = skills.map((s) => s.id);
    const masteryRecords = await this.repo.findMasteryForStudent(studentId, skillIds);
    const masteryMap = new Map(masteryRecords.map((m) => [m.skillId, m]));
    const unlockedSet = new Set(unlockedSkillIds);

    const nodes: SkillTreeNode[] = skills.map((skill) => {
      const mastery = masteryMap.get(skill.id) ?? null;
      const isUnlocked = unlockedSet.has(skill.id);

      return {
        skill,
        mastery: mastery
          ? { ...mastery, isUnlocked }
          : null,
        isUnlocked,
        prerequisites: skill.prerequisiteSkillIds.map((prereqId) => {
          const prereqSkill = skills.find((s) => s.id === prereqId);
          const prereqMastery = masteryMap.get(prereqId);
          return {
            skillId: prereqId,
            skillName: prereqSkill?.name ?? prereqId,
            meshScore: prereqMastery?.meshScore ?? 0,
            requiredScore: 70,
          };
        }),
      };
    });

    return { subject, gradeLevel, nodes };
  }

  /**
   * Returns a ranked list of recommended next skills for a student.
   * Priority:
   *   1. Unlocked, never practiced, closest to prerequisites being met
   *   2. Unlocked, in-progress (0 < meshScore < 80)
   *   3. Mastered but not reviewed in > 14 days (spaced repetition)
   */
  async getRecommendedSkills(
    studentId: string,
    subject: Subject,
    gradeLevel: GradeLevel,
    limit = 5
  ): Promise<Array<{ skillId: string; skillName: string; meshScore: number; reason: string }>> {
    const skills = await this.repo.findSkillsBySubjectAndGrade(subject, gradeLevel);
    const skillIds = skills.map((s) => s.id);
    const [masteryRecords, unlockedIds] = await Promise.all([
      this.repo.findMasteryForStudent(studentId, skillIds),
      this.repo.computeUnlockedSkills(studentId, subject, gradeLevel),
    ]);

    const masteryMap = new Map(masteryRecords.map((m) => [m.skillId, m]));
    const unlockedSet = new Set(unlockedIds);
    const now = Date.now();
    const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;

    type Recommendation = {
      skillId: string;
      skillName: string;
      meshScore: number;
      reason: string;
      priority: number;
    };

    const recommendations: Recommendation[] = [];

    for (const skill of skills) {
      if (!unlockedSet.has(skill.id)) continue;

      const mastery = masteryMap.get(skill.id);
      const meshScore = mastery?.meshScore ?? 0;
      const lastPracticed = mastery?.lastPracticedAt
        ? new Date(mastery.lastPracticedAt).getTime()
        : null;

      if (!mastery || meshScore === 0) {
        recommendations.push({
          skillId: skill.id,
          skillName: skill.name,
          meshScore: 0,
          reason: 'new_skill',
          priority: 1,
        });
      } else if (meshScore > 0 && meshScore < 80) {
        recommendations.push({
          skillId: skill.id,
          skillName: skill.name,
          meshScore,
          reason: 'in_progress',
          priority: 2,
        });
      } else if (meshScore >= 80 && lastPracticed && now - lastPracticed > fourteenDaysMs) {
        recommendations.push({
          skillId: skill.id,
          skillName: skill.name,
          meshScore,
          reason: 'review_due',
          priority: 3,
        });
      }
    }

    // A skill can be unlocked with no questions actually seeded for it yet
    // (Math Grade 2 currently has zero questions for 15 of its 22 skills) —
    // recommending one sends the student straight into a dead-end error.
    const candidateIds = recommendations.map((r) => r.skillId);
    const storedOnly = candidateIds.filter((id) => !skillHasFamilies(id));
    const skillIdsWithQuestions = new Set([
      ...candidateIds.filter(skillHasFamilies),
      ...(storedOnly.length > 0
        ? await this.mongo
            .collection('questions')
            .distinct('skillId', { status: 'active', skillId: { $in: storedOnly } })
        : []),
    ]);

    return recommendations
      .filter((r) => skillIdsWithQuestions.has(r.skillId))
      .sort((a, b) => a.priority - b.priority || a.meshScore - b.meshScore)
      .slice(0, limit)
      .map(({ skillId, skillName, meshScore, reason }) => ({
        skillId,
        skillName,
        meshScore,
        reason,
      }));
  }
}
