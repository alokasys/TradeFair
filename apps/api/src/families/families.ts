/**
 * Runtime item families (question-bank plan, Phase 1): a template that makes
 * a fresh question from a seed whenever a session needs one, instead of a
 * fixed set of rows written by the seed. The question id carries the family,
 * its version and the seed, so the server regenerates the same question to
 * serve, resume and grade it. Nothing is stored, and the answer never leaves
 * the server.
 */
import { randomInt } from 'node:crypto';
import type { Figure, Question, Subject } from '@cognimesh/shared-types';
import { fb, mc, ms } from '../lib/seed-helpers.js';
import { rng, type Rng } from './rng.js';
import { addSubtractFamilies } from './math-3-add-subtract-1000.js';
import { divisionMeaningFamilies } from './math-3-division-meaning.js';
import { massVolumeFamilies } from './math-3-mass-volume.js';
import { graphFamilies } from './math-3-scaled-graphs.js';
import { measureFamilies } from './math-3-measure-line-plots.js';
import { multiplicationMeaningFamilies } from './math-3-multiplication-meaning.js';
import { numberLineFamilies } from './math-3-fractions-number-line.js';
import { geometryFamilies } from './math-3-geometry.js';
import { angleFamilies } from './math-4-angles.js';
import { decimalFamilies } from './math-5-decimals.js';
import { multiplyDivideFamilies } from './math-5-multiply-divide.js';
import { unlikeFractionFamilies } from './math-5-fractions.js';
import { fractionMultiplyFamilies } from './math-5-fraction-multiply.js';
import { expressionUnitFamilies } from './math-5-expressions-units.js';
import { plotShapeFamilies } from './math-5-plots-shapes.js';
import { storedSkillFamilies } from './math-5-stored-skills.js';
import { coordinateGridFamilies } from './math-5-coordinate-grid.js';
import { numberSystemFamilies } from './math-6-number-system.js';
import { expressionFamilies } from './math-6-expressions.js';
import { gradeSixGeometryFamilies } from './math-6-geometry.js';
import { statisticsFamilies } from './math-6-statistics.js';
import { netFamilies } from './math-6-nets.js';
import { gradeEightGeometryFamilies } from './math-8-geometry.js';
import { fractionAreaFamilies } from './math-5-fraction-area.js';
import { volumeFamilies } from './math-5-volume.js';
import { fractionFamilies } from './math-4-fractions.js';
import { linePlotFamilies } from './math-4-line-plots.js';
import { multistepFamilies } from './math-4-multistep.js';
import { placeValueFamilies } from './math-4-place-value.js';
import { preKFamilies } from './prek.js';
import { kindergartenNumberFamilies } from './math-K-number.js';
import { kindergartenMeasureShapeFamilies } from './math-K-measure-shapes.js';
import { kindergartenComposeFamilies } from './math-K-compose.js';
import { gradeOneOperationFamilies } from './math-1-operations.js';
import { gradeOneComposeFamilies } from './math-1-compose.js';
import { gradeTwoFamilies } from './math-2-batch.js';
import { numberLineTwoFamilies } from './math-2-number-line.js';
import { gradeSevenNumberMeasureFamilies } from './math-7-number-measure.js';
import { gradeSevenGeometryFamilies } from './math-7-geometry.js';
import { gradeSevenStatisticsFamilies } from './math-7-statistics.js';
import { gradeEightRootsPowersFamilies } from './math-8-roots-powers.js';
import { gradeEightFunctionsDataFamilies } from './math-8-functions-data.js';
import { gradeEightAnglesProofSlopeFamilies } from './math-8-angles-proof-slope.js';
import { gradeEightDescribeGraphsFamilies } from './math-8-describe-graphs.js';
import { patternFamilies } from './math-3-patterns.js';
import { propertyFamilies } from './math-3-properties.js';
import { twoStepFamilies } from './math-3-two-step.js';
import { unknownFactorFamilies } from './math-3-unknown-factor.js';
import { wordProblemFamilies } from './math-3-word-problems.js';

export type FamilyItem = (
  | { type: 'fill_blank'; prompt: string; answer: number; explanation: string; hint: string }
  | { type: 'multiple_choice'; prompt: string; correct: string; wrong: [string, string, string]; explanation: string; hint: string }
  | { type: 'multi_select'; prompt: string; correct: string[]; wrong: string[]; explanation: string; hint: string }
) & { figure?: Figure };

export interface ItemFamily {
  id: string;
  // Bump whenever a seed would make a different question: a change to
  // generate(), its word lists, instantiate()'s shuffle, the seed helpers or
  // the RNG. Otherwise a question served before a deploy is graded after it
  // against a different one; with the bump its id stops resolving instead.
  // families.test.ts pins every version's output to catch a missed bump.
  version: number;
  skillId: string;
  subject: Subject;
  gradeLevel: string;
  standards: string[];
  dok: 1 | 2 | 3;
  difficultyTier: 'easy' | 'medium' | 'hard';
  tags: string[];
  generate(r: Rng): FamilyItem;
}

export const FAMILIES: readonly ItemFamily[] = [
  ...unknownFactorFamilies,
  ...multiplicationMeaningFamilies,
  ...divisionMeaningFamilies,
  ...wordProblemFamilies,
  ...propertyFamilies,
  ...twoStepFamilies,
  ...patternFamilies,
  ...addSubtractFamilies,
  ...massVolumeFamilies,
  ...numberLineFamilies,
  ...measureFamilies,
  ...graphFamilies,
  ...preKFamilies,
  ...geometryFamilies,
  ...fractionFamilies,
  ...placeValueFamilies,
  ...multistepFamilies,
  ...linePlotFamilies,
  ...angleFamilies,
  ...decimalFamilies,
  ...kindergartenNumberFamilies,
  ...kindergartenMeasureShapeFamilies,
  ...kindergartenComposeFamilies,
  ...multiplyDivideFamilies,
  ...unlikeFractionFamilies,
  ...fractionMultiplyFamilies,
  ...expressionUnitFamilies,
  ...plotShapeFamilies,
  ...storedSkillFamilies,
  ...fractionAreaFamilies,
  ...volumeFamilies,
  ...coordinateGridFamilies,
  ...numberSystemFamilies,
  ...expressionFamilies,
  ...gradeSixGeometryFamilies,
  ...statisticsFamilies,
  ...netFamilies,
  ...gradeEightGeometryFamilies,
  ...gradeOneOperationFamilies,
  ...gradeOneComposeFamilies,
  ...gradeTwoFamilies,
  ...numberLineTwoFamilies,
  ...gradeSevenNumberMeasureFamilies,
  ...gradeSevenGeometryFamilies,
  ...gradeSevenStatisticsFamilies,
  ...gradeEightRootsPowersFamilies,
  ...gradeEightFunctionsDataFamilies,
  ...gradeEightAnglesProofSlopeFamilies,
  ...gradeEightDescribeGraphsFamilies,
];

const byId = new Map(FAMILIES.map((f) => [f.id, f]));
const bySkill = new Map<string, ItemFamily[]>();
for (const f of FAMILIES) bySkill.set(f.skillId, [...(bySkill.get(f.skillId) ?? []), f]);
const ID = /^f_([A-Za-z0-9.-]+)_v(\d+)_([0-9a-f]{8})$/;

export const isFamilyQuestionId = (id: string) => id.startsWith('f_');

export const skillHasFamilies = (skillId: string) => bySkill.has(skillId);

export function familyQuestionId(family: ItemFamily, seed: number): string {
  return `f_${family.id}_v${family.version}_${seed.toString(16).padStart(8, '0')}`;
}

export function instantiate(family: ItemFamily, seed: number): Question {
  const r = rng(seed);
  const item = family.generate(r);
  const { skillId, subject, gradeLevel, difficultyTier, tags } = family;
  let doc;
  if (item.type === 'fill_blank') {
    const answer = String(item.answer);
    doc = fb(skillId, subject, gradeLevel, item.prompt, [answer], answer, item.explanation, difficultyTier, tags);
  } else if (item.type === 'multiple_choice') {
    const options = r.shuffle([item.correct, ...item.wrong]) as [string, string, string, string];
    doc = mc(skillId, subject, gradeLevel, item.prompt, options, options.indexOf(item.correct), item.explanation, difficultyTier, tags);
  } else {
    const options = r.shuffle([...item.correct, ...item.wrong]);
    const correct = options.flatMap((o, i) => (item.correct.includes(o) ? [i] : []));
    doc = ms(skillId, subject, gradeLevel, item.prompt, options, correct, item.explanation, difficultyTier, tags);
  }
  return {
    ...doc,
    ...(item.figure && { prompt: { ...doc.prompt, figure: item.figure } }),
    id: familyQuestionId(family, seed),
    hint: { text: item.hint },
    standards: family.standards,
    dok: family.dok,
    createdBy: `family:${family.id}`,
  } as unknown as Question;
}

/** The question for a family id; null if it isn't one, or its family or version no longer exists. */
export function familyQuestion(id: string): Question | null {
  const m = ID.exec(id);
  const family = m ? byId.get(m[1]!) : undefined;
  if (!m || !family || Number(m[2]) !== family.version) return null;
  return instantiate(family, parseInt(m[3]!, 16));
}

// What makes two questions the same: the words, any figure, and the set of
// choices. "What fraction is at point P?" is a different question on every
// number line, and "Which one is the biggest?" with other animals.
export const promptKey = (q: Question) => {
  const choices = 'options' in q ? q.options.map((o) => o.content.text).sort() : [];
  return JSON.stringify([q.prompt.text, q.prompt.figure ?? null, choices]);
};

/** A fresh question from each of the skill's families, never one whose prompt the session has already had. */
export function familyCandidates(skillId: string, excludeIds: readonly string[]): Question[] {
  const families = bySkill.get(skillId);
  if (!families) return [];
  const excluded = new Set(excludeIds);
  const asked = new Set(excludeIds.map((id) => familyQuestion(id)).flatMap((q) => (q ? [promptKey(q)] : [])));
  const out: Question[] = [];
  for (const family of families) {
    for (let attempt = 0; attempt < 10; attempt++) {
      const q = instantiate(family, randomInt(2 ** 32));
      if (!excluded.has(q.id) && !asked.has(promptKey(q))) {
        out.push(q);
        break;
      }
    }
  }
  return out;
}
