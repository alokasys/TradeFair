/**
 * Question-builder helpers for seed-generated.ts (programmatically generated
 * questions). Hand-written questions live in content/items/ instead. Kept
 * apart from seed.ts, whose top-level `seed().catch(...)` connects to MongoDB
 * when run directly.
 */
import { createHash } from 'node:crypto';

export const NOW = new Date().toISOString();

// Deterministic, so a reseed keeps every generated question's id and the
// answers recorded against it. Hand-written questions pin their id in their
// content file instead (content-items.ts). A skill + prompt must be unique
// in the bank; db:verify enforces it.
export function questionId(skillId: string, prompt: string): string {
  return `q_${createHash('sha256').update(`${skillId}\n${prompt}`).digest('hex').slice(0, 16)}`;
}

// The session UI already shows its own "Correct!" / "Not quite!" verdict, so
// an explanation that opens with one contradicts it after a wrong answer.
function explanationOf(text: string): { text: string } {
  const stripped = text.replace(/^(Correct|Not quite)\s*[!.:—–-]+\s*/, '');
  return { text: stripped.charAt(0).toUpperCase() + stripped.slice(1) };
}

export function mc(
  skillId: string,
  subject: string,
  gradeLevel: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: number,
  explanation: string,
  difficulty: 'easy' | 'medium' | 'hard',
  tags: string[],
  b?: number
) {
  const bVal = b ?? (difficulty === 'easy' ? -1.0 : difficulty === 'medium' ? 0.0 : 1.0);
  return {
    id: questionId(skillId, prompt),
    skillId,
    subject,
    gradeLevel,
    questionType: 'multiple_choice',
    prompt: { text: prompt },
    options: options.map((text, i) => ({
      id: ['a', 'b', 'c', 'd'][i],
      content: { text },
      isCorrect: i === correctIndex,
    })),
    explanation: explanationOf(explanation),
    tags,
    status: 'active',
    calibrationStatus: 'uncalibrated',
    irt: { a: 1.0, b: bVal, c: 0.25 },
    difficultyTier: difficulty,
    responseCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: 'seed',
  };
}

export function tf(
  skillId: string,
  subject: string,
  gradeLevel: string,
  prompt: string,
  isTrue: boolean,
  explanation: string,
  difficulty: 'easy' | 'medium' | 'hard',
  tags: string[]
) {
  return {
    id: questionId(skillId, prompt),
    skillId,
    subject,
    gradeLevel,
    questionType: 'true_false',
    prompt: { text: prompt },
    options: [
      { id: 'a', content: { text: 'True' }, isCorrect: isTrue },
      { id: 'b', content: { text: 'False' }, isCorrect: !isTrue },
    ],
    explanation: explanationOf(explanation),
    tags,
    status: 'active',
    calibrationStatus: 'uncalibrated',
    irt: { a: 1.0, b: difficulty === 'easy' ? -1.0 : difficulty === 'medium' ? 0.0 : 1.0, c: 0.5 },
    difficultyTier: difficulty,
    responseCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: 'seed',
  };
}

// "mechanical (motion) energy" -> also "mechanical energy" and "motion energy":
// no student types a parenthetical gloss verbatim.
function withGlossVariants(value: string): string[] {
  const m = /^(.*?)(\S+) \(([^)]+)\)(.*)$/.exec(value);
  if (!m) return [value];
  const [, before, word, gloss, after] = m;
  return [value, `${before}${word}${after}`, `${before}${gloss}${after}`];
}

export function fb(
  skillId: string,
  subject: string,
  gradeLevel: string,
  prompt: string,
  acceptedValues: string[],
  displayAnswer: string,
  explanation: string,
  difficulty: 'easy' | 'medium' | 'hard',
  tags: string[]
) {
  return {
    id: questionId(skillId, prompt),
    skillId,
    subject,
    gradeLevel,
    questionType: 'fill_blank',
    prompt: { text: prompt },
    answer: {
      acceptedValues: [...new Set(acceptedValues.flatMap(withGlossVariants).map((v) => v.toLowerCase()))],
      displayAnswer,
    },
    explanation: explanationOf(explanation),
    tags,
    status: 'active',
    calibrationStatus: 'uncalibrated',
    irt: { a: 1.0, b: difficulty === 'easy' ? -1.0 : difficulty === 'medium' ? 0.0 : 1.0, c: 0.0 },
    difficultyTier: difficulty,
    responseCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: 'seed',
  };
}

export function ms(
  skillId: string,
  subject: string,
  gradeLevel: string,
  prompt: string,
  options: string[],
  correctIndices: number[],
  explanation: string,
  difficulty: 'easy' | 'medium' | 'hard',
  tags: string[]
) {
  return {
    id: questionId(skillId, prompt),
    skillId,
    subject,
    gradeLevel,
    questionType: 'multi_select',
    prompt: { text: prompt },
    options: options.map((text, i) => ({
      id: String.fromCharCode(97 + i),
      content: { text },
      isCorrect: correctIndices.includes(i),
    })),
    minCorrect: correctIndices.length,
    explanation: explanationOf(explanation),
    tags,
    status: 'active',
    calibrationStatus: 'uncalibrated',
    irt: { a: 1.0, b: difficulty === 'easy' ? -1.0 : difficulty === 'medium' ? 0.0 : 1.0, c: 0.0 },
    difficultyTier: difficulty,
    responseCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: 'seed',
  };
}

export function ord(
  skillId: string,
  subject: string,
  gradeLevel: string,
  prompt: string,
  itemsInCorrectOrder: string[],
  explanation: string,
  difficulty: 'easy' | 'medium' | 'hard',
  tags: string[]
) {
  return {
    id: questionId(skillId, prompt),
    skillId,
    subject,
    gradeLevel,
    questionType: 'ordering',
    prompt: { text: prompt },
    items: itemsInCorrectOrder.map((text, i) => ({
      id: String.fromCharCode(97 + i),
      content: { text },
      correctPosition: i,
    })),
    explanation: explanationOf(explanation),
    tags,
    status: 'active',
    calibrationStatus: 'uncalibrated',
    irt: { a: 1.0, b: difficulty === 'easy' ? -1.0 : difficulty === 'medium' ? 0.0 : 1.0, c: 0.0 },
    difficultyTier: difficulty,
    responseCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: 'seed',
  };
}

export function match(
  skillId: string,
  subject: string,
  gradeLevel: string,
  prompt: string,
  pairs: [string, string][],
  explanation: string,
  difficulty: 'easy' | 'medium' | 'hard',
  tags: string[]
) {
  return {
    id: questionId(skillId, prompt),
    skillId,
    subject,
    gradeLevel,
    questionType: 'matching',
    prompt: { text: prompt },
    pairs: pairs.map(([left, right], i) => ({
      leftId: `l${i}`,
      leftContent: { text: left },
      rightId: `r${i}`,
      rightContent: { text: right },
    })),
    explanation: explanationOf(explanation),
    tags,
    status: 'active',
    calibrationStatus: 'uncalibrated',
    irt: { a: 1.0, b: difficulty === 'easy' ? -1.0 : difficulty === 'medium' ? 0.0 : 1.0, c: 0.0 },
    difficultyTier: difficulty,
    responseCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: 'seed',
  };
}
