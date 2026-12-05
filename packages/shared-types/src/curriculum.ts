import type { GradeLevel, ISODateString, Subject, UUID } from './common.js';

// ─────────────────────────────────────────────
// Skill — the atomic unit of curriculum
// ─────────────────────────────────────────────

export interface Skill {
  id: string; // Human-readable slug: "math-2-addition-within-20"
  subject: Subject;
  gradeLevel: GradeLevel;
  name: string; // "Addition within 20"
  description: string;
  ccssStandards: string[]; // ["CCSS.MATH.CONTENT.2.OA.A.1"]
  prerequisiteSkillIds: string[]; // Skills that must reach MeshScore >= 70 before this unlocks
  positionInTree: number; // Ordering within the same grade/subject for display
  estimatedMinutes: number; // Avg time to reach mastery
  isActive: boolean;
}

/**
 * A student's mastery record for a specific skill.
 * This is the most important read model in the system.
 */
export interface SkillMastery {
  studentId: UUID;
  skillId: string;
  meshScore: number; // 0–100; 100 = mastered
  thetaEstimate: number; // IRT ability estimate; updated after each session
  totalAttempts: number;
  totalCorrect: number;
  lastPracticedAt: ISODateString | null;
  masteredAt: ISODateString | null; // Set when meshScore first reaches 100
  isUnlocked: boolean; // True when all prerequisites are met
}

// ─────────────────────────────────────────────
// Skill tree (DAG representation for the client)
// ─────────────────────────────────────────────

export interface SkillTreeNode {
  skill: Skill;
  mastery: SkillMastery | null; // Null for skills not yet encountered
  isUnlocked: boolean;
  prerequisites: Array<{
    skillId: string;
    skillName: string;
    meshScore: number;
    requiredScore: number; // Typically 70
  }>;
}

export interface SkillTree {
  subject: Subject;
  gradeLevel: GradeLevel;
  nodes: SkillTreeNode[];
}

// ─────────────────────────────────────────────
// Classroom and Assignments
// ─────────────────────────────────────────────

export interface Classroom {
  id: UUID;
  teacherId: UUID;
  name: string;
  gradeLevel: GradeLevel;
  schoolId: UUID;
  joinCode: string; // 6-char alphanumeric, unique
  isActive: boolean;
  createdAt: ISODateString;
}

export interface Assignment {
  id: UUID;
  teacherId: UUID;
  classId: UUID;
  name: string;
  skillIds: string[];
  dueDate: ISODateString | null;
  createdAt: ISODateString;
}

export interface AssignmentProgress {
  assignmentId: UUID;
  studentId: UUID;
  skillId: string;
  meshScore: number;
  completedAt: ISODateString | null; // Set when meshScore >= 80 for this skill
}
