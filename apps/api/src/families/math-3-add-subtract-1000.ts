/**
 * math-3-add-within-1000 and math-3-subtract-within-1000: CCSS 3.NBT.A.2,
 * built to the item spec in content/specs/math/3/NBT.md. Explanations follow
 * the column method with regrouping in words. Wrong options are the spec's
 * named mistakes, computed from the problem.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const A2 = 'CCSS.MATH.CONTENT.3.NBT.A.2';

const addCommon = { version: 1, skillId: 'math-3-add-within-1000', subject: 'math' as const, gradeLevel: '3', standards: [A2] };
const subCommon = { version: 1, skillId: 'math-3-subtract-within-1000', subject: 'math' as const, gradeLevel: '3', standards: [A2] };

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];

const placeDigits = (n: number) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10] as const;

type AddKind = 'none' | 'ones' | 'tens' | 'both';
type SubKind = AddKind | 'zero';

function addParts(a: number, b: number) {
  const [ah, at, ao] = placeDigits(a);
  const [bh, bt, bo] = placeDigits(b);
  const ones = ao + bo;
  const c1 = ones >= 10 ? 1 : 0;
  const tens = at + bt + c1;
  const c2 = tens >= 10 ? 1 : 0;
  const hundreds = ah + bh + c2;
  const kind: AddKind = c1 && c2 ? 'both' : c1 ? 'ones' : c2 ? 'tens' : 'none';
  const work =
    `Add the ones: ${ao} + ${bo} = ${ones}${c1 ? `, so write ${ones % 10} and regroup 1 ten` : ''}. ` +
    `Add the tens: ${c1 ? '1 + ' : ''}${at} + ${bt} = ${tens}${c2 ? `, so write ${tens % 10} and regroup 1 hundred` : ''}. ` +
    `Add the hundreds: ${c2 ? '1 + ' : ''}${ah} + ${bh} = ${hundreds}. So ${a} + ${b} = ${a + b}.`;
  return { kind, work, at, bt, ao, bo };
}

function subParts(a: number, b: number) {
  const [ah, at, ao] = placeDigits(a);
  const [bh, bt, bo] = placeDigits(b);
  const b1 = ao < bo ? 1 : 0;
  const b2 = at - b1 < bt ? 1 : 0;
  const ones = ao + 10 * b1;
  const tens = at - b1 + 10 * b2;
  const hundreds = ah - b2;
  const kind: SubKind = b1 && at === 0 ? 'zero' : b1 && b2 ? 'both' : b1 ? 'ones' : b2 ? 'tens' : 'none';
  const zeroNote = kind === 'zero' ? 'There are no tens to regroup, so a hundred becomes 10 tens, and then a ten becomes 10 ones. ' : '';
  const work =
    kind === 'none'
      ? `Subtract each place: ${ao} − ${bo} = ${ao - bo}, ${at} − ${bt} = ${at - bt} and ${ah} − ${bh} = ${ah - bh}. So ${a} − ${b} = ${a - b}.`
      : `${zeroNote}Regroup: ${a} is ${hundreds} hundreds, ${tens} tens and ${ones} ones. ${ones} − ${bo} = ${ones - bo}, ${tens} − ${bt} = ${tens - bt} and ${hundreds} − ${bh} = ${hundreds - bh}. So ${a} − ${b} = ${a - b}.`;
  // Smaller digit from larger in each place, and regrouping without taking
  // the regrouped hundred (or ten) away from the place it came from.
  const smallerFromLarger = 100 * Math.abs(ah - bh) + 10 * Math.abs(at - bt) + Math.abs(ao - bo);
  const notReduced = a - b + (b2 ? 100 : b1 ? 10 : 0);
  return { kind, work, smallerFromLarger, notReduced };
}

const ADD_KINDS: AddKind[] = ['none', 'ones', 'tens', 'both'];
const SUB_KINDS: SubKind[] = ['none', 'ones', 'tens', 'both', 'zero'];

/** Two three-digit numbers with a sum within 999 that regroup the way `kind` says. */
function addPair(r: Rng, kind: AddKind) {
  for (;;) {
    const a = r.int(100, 899);
    const b = r.int(100, 999 - a);
    if (b >= 100 && addParts(a, b).kind === kind) return { a, b };
  }
}

/** a − b with a three-digit b, regrouping the way `kind` says. */
function subPair(r: Rng, kind: SubKind) {
  for (;;) {
    // Across zero needs a 0 in the tens place.
    const a = kind === 'zero' ? 100 * r.int(2, 9) + r.int(0, 8) : r.int(200, 999);
    const b = r.int(100, a - 1);
    if (subParts(a, b).kind === kind) return { a, b };
  }
}

const ADD_HINT = 'Add the ones first. If they make 10 or more, regroup a ten.';
const SUB_HINT = "Start with the ones. If the top digit is smaller, regroup from the next place. If that place is 0, regroup a hundred first.";

/** A sum that regroups twice, with the tens making 10 or more on their own, so each forgotten regroup gives a different wrong answer. */
function twiceRegrouped(r: Rng) {
  for (;;) {
    const { a, b } = addPair(r, 'both');
    const p = addParts(a, b);
    if (p.at + p.bt >= 10) return { a, b, work: p.work };
  }
}

export const addSubtractFamilies: ItemFamily[] = [
  {
    ...addCommon,
    id: 'math-3-add-within-1000.compute',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['addition', 'place-value'],
    generate(r): FamilyItem {
      const { a, b } = addPair(r, r.pick(ADD_KINDS));
      return { type: 'fill_blank', prompt: `${a} + ${b} = ?`, answer: a + b, explanation: addParts(a, b).work, hint: ADD_HINT };
    },
  },
  {
    ...addCommon,
    id: 'math-3-add-within-1000.mistakes',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['addition', 'place-value', 'regrouping'],
    generate(r): FamilyItem {
      const { a, b, work } = twiceRegrouped(r);
      const sum = a + b;
      return {
        type: 'multiple_choice',
        prompt: `${a} + ${b} = ?`,
        correct: String(sum),
        // Forgets the regrouped ten, the regrouped hundred, or both.
        wrong: [String(sum - 10), String(sum - 100), String(sum - 110)],
        explanation: `${work} Each regrouped ten or hundred has to be added in the next place.`,
        hint: ADD_HINT,
      };
    },
  },
  {
    ...addCommon,
    id: 'math-3-add-within-1000.check',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['addition', 'inverse-operations'],
    generate(r): FamilyItem {
      const { a, b } = twiceRegrouped(r);
      const [big, small] = a >= b ? [a, b] : [b, a];
      const sum = big + small;
      const right = r.int(0, 1) === 0;
      const claimed = right ? sum : sum - r.pick([10, 100, 110]);
      const name = r.pick(NAMES);
      const back = claimed - small;
      const options = [
        `Yes. ${claimed} − ${small} = ${back}.`,
        `No. ${claimed} − ${small} = ${back}.`,
        `Yes. ${big} − ${small} = ${big - small}.`,
        `No. ${big} − ${small} = ${big - small}.`,
      ];
      const correct = right ? 0 : 1;
      return {
        type: 'multiple_choice',
        prompt: `${name} works out ${big} + ${small} = ${claimed}. Check by subtracting: is ${name} right?`,
        correct: options[correct]!,
        wrong: options.filter((_, i) => i !== correct) as [string, string, string],
        explanation: `Subtracting undoes adding: if ${big} + ${small} = ${claimed}, then ${claimed} − ${small} must be ${big}. It is ${back}, so ${name} is ${right ? 'right' : `not right. The sum is ${sum}`}.`,
        hint: 'Subtracting undoes adding. Take one of the numbers away from the answer: do you get the other one back?',
      };
    },
  },
  {
    ...subCommon,
    id: 'math-3-subtract-within-1000.compute',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['subtraction', 'place-value'],
    generate(r): FamilyItem {
      const { a, b } = subPair(r, r.pick(SUB_KINDS));
      return { type: 'fill_blank', prompt: `${a} − ${b} = ?`, answer: a - b, explanation: subParts(a, b).work, hint: SUB_HINT };
    },
  },
  {
    ...subCommon,
    id: 'math-3-subtract-within-1000.mistakes',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['subtraction', 'place-value', 'regrouping'],
    generate(r): FamilyItem {
      for (;;) {
        const { a, b } = subPair(r, r.pick(['ones', 'tens', 'both', 'zero'] as const));
        const p = subParts(a, b);
        const wrong = [p.smallerFromLarger, p.notReduced, a + b];
        // Adding instead must stay within 1000, and every option must differ.
        if (a + b > 1000 || new Set([a - b, ...wrong]).size < 4) continue;
        return {
          type: 'multiple_choice',
          prompt: `${a} − ${b} = ?`,
          correct: String(a - b),
          wrong: wrong.map(String) as [string, string, string],
          explanation: `${p.work} Taking the smaller digit from the larger one in each place gives ${p.smallerFromLarger}, which isn't the answer.`,
          hint: SUB_HINT,
        };
      }
    },
  },
  {
    ...subCommon,
    id: 'math-3-subtract-within-1000.check',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['subtraction', 'inverse-operations'],
    generate(r): FamilyItem {
      for (;;) {
        const { a, b } = subPair(r, r.pick(['ones', 'tens', 'both', 'zero'] as const));
        const p = subParts(a, b);
        const right = r.int(0, 1) === 0;
        const claimed = right ? a - b : r.pick([p.smallerFromLarger, p.notReduced]);
        const back = claimed + b;
        if (back > 1000 || a + b > 1000 || (!right && claimed === a - b)) continue;
        const name = r.pick(NAMES);
        const options = [`Yes. ${claimed} + ${b} = ${back}.`, `No. ${claimed} + ${b} = ${back}.`, `Yes. ${a} + ${b} = ${a + b}.`, `No. ${a} + ${b} = ${a + b}.`];
        const correct = right ? 0 : 1;
        return {
          type: 'multiple_choice',
          prompt: `${name} works out ${a} − ${b} = ${claimed}. Check by adding: is ${name} right?`,
          correct: options[correct]!,
          wrong: options.filter((_, i) => i !== correct) as [string, string, string],
          explanation: `Adding undoes subtracting: if ${a} − ${b} = ${claimed}, then ${claimed} + ${b} must be ${a}. It is ${back}, so ${name} is ${right ? 'right' : `not right. The difference is ${a - b}`}.`,
          hint: 'Adding undoes subtracting. Add the answer to the number taken away: do you get the first number back?',
        };
      }
    },
  },
];
