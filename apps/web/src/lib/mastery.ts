import type { SkillNode } from './api';

export type SkillStatus = 'mastered' | 'in-progress' | 'not-started' | 'locked';

// One definition for every page. "Mastered" is the server's masteredAt: set
// the first time the score reaches 100 and kept even if it later dips, which
// is what badges, stats and the teacher view already count. A skill the
// student has practiced is never shown as locked, even if its prerequisites
// changed or a premium student opened it directly.
export function isMastered(node: SkillNode): boolean {
  return Boolean(node.mastery?.masteredAt);
}

export function isPracticed(node: SkillNode): boolean {
  return (node.mastery?.totalAttempts ?? 0) > 0;
}

export function skillStatus(node: SkillNode): SkillStatus {
  if (isMastered(node)) return 'mastered';
  if (isPracticed(node)) return 'in-progress';
  return node.isUnlocked ? 'not-started' : 'locked';
}

/** Mean mastery score over the skills the student has practiced; null if none. */
export function averageMastery(nodes: SkillNode[]): number | null {
  const practiced = nodes.filter(isPracticed);
  if (practiced.length === 0) return null;
  return Math.round(practiced.reduce((sum, n) => sum + (n.mastery?.meshScore ?? 0), 0) / practiced.length);
}

export const MASTERY_EXPLAINER =
  'Mastery is our estimate of how well you know a skill, from 0 to 100. It weighs how hard each question was, so it is not the same as percent correct. Reach 100 to master a skill.';
