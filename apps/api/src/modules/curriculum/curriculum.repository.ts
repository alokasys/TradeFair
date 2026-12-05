import type { Pool } from 'pg';
import type { GradeLevel, Skill, SkillMastery, Subject } from '@cognimesh/shared-types';

export class CurriculumRepository {
  constructor(private readonly pool: Pool) {}

  async findSkillById(skillId: string): Promise<Skill | null> {
    const result = await this.pool.query<Skill>(
      `SELECT
         id, subject, grade_level as "gradeLevel", name, description,
         ccss_standards as "ccssStandards",
         prerequisite_skill_ids as "prerequisiteSkillIds",
         position_in_tree as "positionInTree",
         estimated_minutes as "estimatedMinutes",
         is_active as "isActive"
       FROM skills
       WHERE id = $1 AND is_active = true`,
      [skillId]
    );
    return result.rows[0] ?? null;
  }

  async findSkillsBySubjectAndGrade(subject: Subject, gradeLevel: GradeLevel): Promise<Skill[]> {
    const result = await this.pool.query<Skill>(
      `SELECT
         id, subject, grade_level as "gradeLevel", name, description,
         ccss_standards as "ccssStandards",
         prerequisite_skill_ids as "prerequisiteSkillIds",
         position_in_tree as "positionInTree",
         estimated_minutes as "estimatedMinutes",
         is_active as "isActive"
       FROM skills
       WHERE subject = $1 AND grade_level = $2 AND is_active = true
       ORDER BY position_in_tree ASC`,
      [subject, gradeLevel]
    );
    return result.rows;
  }

  async findMasteryForStudent(
    studentId: string,
    skillIds: string[]
  ): Promise<SkillMastery[]> {
    if (skillIds.length === 0) return [];

    const result = await this.pool.query<SkillMastery>(
      `SELECT
         student_id as "studentId", skill_id as "skillId",
         mesh_score as "meshScore", theta_estimate as "thetaEstimate",
         total_attempts as "totalAttempts", total_correct as "totalCorrect",
         last_practiced_at as "lastPracticedAt",
         mastered_at as "masteredAt",
         is_unlocked as "isUnlocked",
         created_at as "createdAt", updated_at as "updatedAt"
       FROM skill_mastery
       WHERE student_id = $1 AND skill_id = ANY($2)`,
      [studentId, skillIds]
    );
    return result.rows;
  }

  async findAllMasteryForStudent(studentId: string): Promise<SkillMastery[]> {
    const result = await this.pool.query<SkillMastery>(
      `SELECT
         student_id as "studentId", skill_id as "skillId",
         mesh_score as "meshScore", theta_estimate as "thetaEstimate",
         total_attempts as "totalAttempts", total_correct as "totalCorrect",
         last_practiced_at as "lastPracticedAt",
         mastered_at as "masteredAt",
         is_unlocked as "isUnlocked",
         created_at as "createdAt", updated_at as "updatedAt"
       FROM skill_mastery
       WHERE student_id = $1`,
      [studentId]
    );
    return result.rows;
  }

  async upsertMastery(params: {
    studentId: string;
    skillId: string;
    meshScore: number;
    thetaEstimate: number;
    totalAttempts: number;
    totalCorrect: number;
    isUnlocked: boolean;
  }): Promise<SkillMastery> {
    const result = await this.pool.query<SkillMastery>(
      `INSERT INTO skill_mastery
         (student_id, skill_id, mesh_score, theta_estimate,
          total_attempts, total_correct, last_practiced_at, is_unlocked,
          mastered_at)
       VALUES ($1, $2, $3::smallint, $4, $5, $6, NOW(), $7,
         CASE WHEN $3::smallint >= 100 THEN NOW() ELSE NULL END)
       ON CONFLICT (student_id, skill_id) DO UPDATE SET
         mesh_score = EXCLUDED.mesh_score,
         theta_estimate = EXCLUDED.theta_estimate,
         total_attempts = EXCLUDED.total_attempts,
         total_correct = EXCLUDED.total_correct,
         last_practiced_at = NOW(),
         is_unlocked = EXCLUDED.is_unlocked,
         mastered_at = CASE
           WHEN skill_mastery.mastered_at IS NULL AND EXCLUDED.mesh_score >= 100 THEN NOW()
           ELSE skill_mastery.mastered_at
         END,
         updated_at = NOW()
       RETURNING
         student_id as "studentId", skill_id as "skillId",
         mesh_score as "meshScore", theta_estimate as "thetaEstimate",
         total_attempts as "totalAttempts", total_correct as "totalCorrect",
         last_practiced_at as "lastPracticedAt", mastered_at as "masteredAt",
         is_unlocked as "isUnlocked", created_at as "createdAt", updated_at as "updatedAt"`,
      [
        params.studentId,
        params.skillId,
        params.meshScore,
        params.thetaEstimate,
        params.totalAttempts,
        params.totalCorrect,
        params.isUnlocked,
      ]
    );
    return result.rows[0]!;
  }

  /**
   * Determines which skills a student has unlocked based on prerequisite mesh scores.
   * A skill unlocks when all prerequisites have meshScore >= 70.
   *
   * Optimized: single query using a lateral join instead of N correlated subqueries.
   */
  async computeUnlockedSkills(
    studentId: string,
    subject: Subject,
    gradeLevel: GradeLevel
  ): Promise<string[]> {
    const result = await this.pool.query<{ id: string }>(
      `WITH student_mastery AS (
         -- Pre-fetch all mastery records for this student once
         SELECT skill_id, mesh_score
         FROM skill_mastery
         WHERE student_id = $3
       ),
       skill_prereqs AS (
         -- Expand each skill's prerequisites into rows
         SELECT s.id AS skill_id, prereq_id
         FROM skills s, unnest(s.prerequisite_skill_ids) AS prereq_id
         WHERE s.subject = $1
           AND s.grade_level = $2
           AND s.is_active = true
           AND array_length(s.prerequisite_skill_ids, 1) IS NOT NULL
       ),
       unmet AS (
         -- Find skills with at least one unmet prerequisite
         SELECT sp.skill_id
         FROM skill_prereqs sp
         LEFT JOIN student_mastery sm ON sm.skill_id = sp.prereq_id
         WHERE COALESCE(sm.mesh_score, 0) < 70
         GROUP BY sp.skill_id
       )
       -- Skills with no prerequisites OR all prerequisites met
       SELECT s.id
       FROM skills s
       WHERE s.subject = $1
         AND s.grade_level = $2
         AND s.is_active = true
         AND (
           array_length(s.prerequisite_skill_ids, 1) IS NULL
           OR s.id NOT IN (SELECT skill_id FROM unmet)
         )`,
      [subject, gradeLevel, studentId]
    );
    return result.rows.map((r) => r.id);
  }
}
