/**
 * Grade 5 fractions with unlike denominators, built to the item specs in
 * content/specs/math/5/NF.md:
 * - math-5-fractions-unlike: CCSS 5.NF.A.1;
 * - math-5-fraction-word-problems: CCSS 5.NF.A.2.
 * Fractions are [numerator, denominator] pairs of whole numbers. A choice
 * that is one fraction or mixed number is shown in simplest form, the right
 * one and the wrong ones alike, so simplest form never marks the answer.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const NF1 = 'CCSS.MATH.CONTENT.5.NF.A.1';
const NF2 = 'CCSS.MATH.CONTENT.5.NF.A.2';

const unlike = { version: 1, skillId: 'math-5-fractions-unlike', subject: 'math' as const, gradeLevel: '5', standards: [NF1] };
const stories = { version: 1, skillId: 'math-5-fraction-word-problems', subject: 'math' as const, gradeLevel: '5', standards: [NF2] };

export type Frac = [number, number];

export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
export const simplest = ([n, d]: Frac): Frac => [n / gcd(n, d), d / gcd(n, d)];
export const plus = ([a, b]: Frac, [c, d]: Frac): Frac => simplest([a * d + c * b, b * d]);
export const minus = ([a, b]: Frac, [c, d]: Frac): Frac => simplest([a * d - c * b, b * d]);
const less = ([a, b]: Frac, [c, d]: Frac) => a * d < c * b;
export const same = ([a, b]: Frac, [c, d]: Frac) => a * d === c * b;

/** 3/4, 1 5/12 or 2: a proper fraction, a mixed number or a whole number, in simplest form. */
export function show(f: Frac): string {
  const [n, d] = simplest(f);
  if (n % d === 0) return String(n / d);
  return n > d ? `${Math.floor(n / d)} ${n % d}/${d}` : `${n}/${d}`;
}
/** The fraction as written, not simplified: 8/12. */
export const raw = ([n, d]: Frac) => `${n}/${d}`;

const DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12];

/** Two fractions in simplest form with different denominators whose least common denominator is at most 24. */
function unlikePair(r: Rng): [Frac, Frac] {
  for (;;) {
    const [b, d] = [r.pick(DENOMINATORS), r.pick(DENOMINATORS)];
    if (b === d || lcm(b, d) > 24) continue;
    const [a, c] = [r.int(1, b - 1), r.int(1, d - 1)];
    if (gcd(a, b) !== 1 || gcd(c, d) !== 1) continue;
    return [[a, b], [c, d]];
  }
}

/** The common-denominator step, written out: "2/3 = 8/12 and 1/4 = 3/12". */
function rename(x: Frac, y: Frac): { l: number; x: Frac; y: Frac; text: string } {
  const l = lcm(x[1], y[1]);
  const [rx, ry]: [Frac, Frac] = [[(x[0] * l) / x[1], l], [(y[0] * l) / y[1], l]];
  const text = [[x, rx], [y, ry]].map(([f, g]) => (f![1] === l ? `${raw(f!)} already has the denominator ${l}` : `${raw(f!)} = ${raw(g!)}`)).join(', and ');
  return { l, x: rx, y: ry, text };
}

/** "11/12", or "14/12 = 1 1/6" when the result simplifies. */
const result = (f: Frac) => (raw(f) === show(f) ? raw(f) : `${raw(f)} = ${show(f)}`);

export const distinct = (fracs: Frac[]) => fracs.every((f, i) => f[0] > 0 && fracs.every((g, j) => i === j || !same(f, g)));

const STORIES: { op: '+' | '−'; unit: [string, string]; text: (x: string, y: string) => string }[] = [
  { op: '+', unit: ['mile', 'miles'], text: (x, y) => `Maya ran ${x} mile on Monday and ${y} mile on Tuesday. How far did she run on the two days together?` },
  { op: '+', unit: ['cup', 'cups'], text: (x, y) => `A recipe uses ${x} cup of milk and ${y} cup of water. How much liquid is that in all?` },
  { op: '+', unit: ['hour', 'hours'], text: (x, y) => `Leo spent ${x} hour reading and ${y} hour drawing. How long did he spend on both?` },
  { op: '−', unit: ['meter', 'meters'], text: (x, y) => `A ribbon is ${x} meter long. Priya cuts off ${y} meter. How much ribbon is left?` },
  { op: '−', unit: ['cup', 'cups'], text: (x, y) => `A recipe uses ${x} cup of flour and ${y} cup of sugar. How much more flour than sugar does it use?` },
  { op: '−', unit: ['pizza', 'pizza'], text: (x, y) => `Omar had ${x} of a pizza. He ate ${y} of the whole pizza. How much of the pizza is left?` },
];

export const unlikeFractionFamilies: ItemFamily[] = [
  {
    ...unlike,
    id: 'math-5-fractions-unlike.add-subtract',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['fractions', 'unlike-denominators'],
    generate(r): FamilyItem {
      for (;;) {
        let [x, y] = unlikePair(r);
        const add = r.int(0, 1) === 0;
        if (!add && less(x, y)) [x, y] = [y, x];
        if (!add && same(x, y)) continue;
        const { l, x: rx, y: ry, text } = rename(x, y);
        const answer: Frac = add ? plus(x, y) : minus(x, y);
        const across: Frac = add ? [x[0] + y[0], x[1] + y[1]] : [Math.abs(x[0] - y[0]), Math.abs(x[1] - y[1]) || 1];
        const tops: Frac = add ? [x[0] + y[0], l] : [Math.abs(x[0] - y[0]), l];
        // Renamed right, then the denominators added too; or, for subtraction, added instead.
        const third: Frac = add ? [rx[0] + ry[0], 2 * l] : plus(x, y);
        const wrong = [across, tops, third];
        if (!distinct([answer, ...wrong])) continue;
        const op = add ? '+' : '−';
        const sum: Frac = [add ? rx[0] + ry[0] : rx[0] - ry[0], l];
        return {
          type: 'multiple_choice',
          prompt: `${raw(x)} ${op} ${raw(y)} = ?`,
          correct: show(answer),
          wrong: wrong.map(show) as [string, string, string],
          explanation: `Use the common denominator ${l}: ${text}. Then ${raw(rx)} ${op} ${raw(ry)} = ${result(sum)}.`,
          hint: `Find a number that both ${x[1]} and ${y[1]} divide into evenly.`,
        };
      }
    },
  },
  {
    ...unlike,
    id: 'math-5-fractions-unlike.common-denominator',
    dok: 2,
    difficultyTier: 'easy',
    tags: ['fractions', 'unlike-denominators', 'equivalent-fractions'],
    generate(r): FamilyItem {
      for (;;) {
        const [x, y] = unlikePair(r);
        const { l, x: rx, y: ry, text } = rename(x, y);
        const both = (f: Frac, g: Frac) => `${raw(f)} + ${raw(g)}`;
        const right = both(rx, ry);
        // Renaming by adding to the top and bottom (1/2 → 3/4), on a fraction that needs renaming.
        const added = (f: Frac): Frac => [f[0] + l - f[1], l];
        const wrong = [both([x[0], l], [y[0], l]), x[1] !== l ? both(added(x), ry) : both(rx, added(y)), both([x[0], x[1] + y[1]], [y[0], x[1] + y[1]])];
        if (new Set([right, ...wrong]).size !== 4) continue;
        return {
          type: 'multiple_choice',
          prompt: `To add ${raw(x)} + ${raw(y)}, which sum with a common denominator can you use instead?`,
          correct: right,
          wrong: wrong as [string, string, string],
          explanation: `${l} is a multiple of both ${x[1]} and ${y[1]}. To rename a fraction, multiply its top and bottom by the same number: ${text}. So ${raw(x)} + ${raw(y)} is the same as ${right}.`,
          hint: 'When you change a denominator, the numerator has to change by the same factor.',
        };
      }
    },
  },
  {
    ...unlike,
    id: 'math-5-fractions-unlike.mixed-numbers',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['fractions', 'unlike-denominators', 'mixed-numbers'],
    generate(r): FamilyItem {
      for (;;) {
        const [fx, fy] = unlikePair(r);
        const [wx, wy] = [r.int(1, 5), r.int(1, 4)];
        const add = r.int(0, 1) === 0;
        if (!add && wx <= wy) continue;
        const x: Frac = [wx * fx[1] + fx[0], fx[1]];
        const y: Frac = [wy * fy[1] + fy[0], fy[1]];
        const answer: Frac = add ? plus(x, y) : minus(x, y);
        const { l, x: rx, y: ry } = rename(fx, fy);
        // Wholes and fractions done apart, without carrying or regrouping.
        // Without a carry or a regrouping to forget, the slip is one that isn't needed.
        const carry = add && !less(plus(fx, fy), [1, 1]);
        const regroup = !add && less(fx, fy);
        const parts: Frac = add
          ? carry
            ? plus([wx + wy, 1], minus(plus(fx, fy), [1, 1]))
            : plus(answer, [1, 1])
          : regroup
            ? plus([wx - wy, 1], minus(fy, fx))
            : minus(answer, [1, 1]);
        const across: Frac = plus([add ? wx + wy : wx - wy, 1], [Math.max(add ? fx[0] + fy[0] : Math.abs(fx[0] - fy[0]), 1), fx[1] + fy[1]]);
        const tops: Frac = plus([add ? wx + wy : wx - wy, 1], [Math.max(add ? fx[0] + fy[0] : Math.abs(fx[0] - fy[0]), 1), l]);
        const wrong = [parts, across, tops];
        if (!distinct([answer, ...wrong])) continue;
        const op = add ? '+' : '−';
        const renamed = [[x, fx, wx, rx], [y, fy, wy, ry]]
          .filter(([, f]) => (f as Frac)[1] !== l)
          .map(([m, , w, g]) => `${show(m as Frac)} = ${w} ${raw(g as Frac)}`)
          .join(' and ');
        const step = add
          ? `${wx} + ${wy} = ${wx + wy}, and ${raw(rx)} + ${raw(ry)} = ${raw([rx[0] + ry[0], l])}.${carry ? ` That is more than 1, so it adds 1 to the whole number.` : ''}`
          : regroup
            ? `${raw(rx)} is less than ${raw(ry)}, so regroup: ${wx} ${raw(rx)} = ${wx - 1} ${raw([rx[0] + l, l])}. Then ${wx - 1} − ${wy} = ${wx - 1 - wy}, and ${raw([rx[0] + l, l])} − ${raw(ry)} = ${raw([rx[0] + l - ry[0], l])}.`
            : `${wx} − ${wy} = ${wx - wy}, and ${raw(rx)} − ${raw(ry)} = ${raw([rx[0] - ry[0], l])}.`;
        return {
          type: 'multiple_choice',
          prompt: `${show(x)} ${op} ${show(y)} = ?`,
          correct: show(answer),
          wrong: wrong.map(show) as [string, string, string],
          explanation: `Use the common denominator ${l}: ${renamed}. ${step} So ${show(x)} ${op} ${show(y)} = ${show(answer)}.`,
          hint: add ? 'Add the fractions first. Do they make more than 1?' : 'Compare the fractions first. Is there enough to subtract, or do you need to regroup?',
        };
      }
    },
  },
  {
    ...stories,
    id: 'math-5-fraction-word-problems.story',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'unlike-denominators', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const story = r.pick(STORIES);
        let [x, y] = unlikePair(r);
        if (story.op === '−' && less(x, y)) [x, y] = [y, x];
        if (story.op === '−' && same(x, y)) continue;
        const add = story.op === '+';
        const { l, x: rx, y: ry, text } = rename(x, y);
        const answer: Frac = add ? plus(x, y) : minus(x, y);
        const across: Frac = add ? [x[0] + y[0], x[1] + y[1]] : [Math.abs(x[0] - y[0]), Math.abs(x[1] - y[1]) || 1];
        const tops: Frac = add ? [x[0] + y[0], l] : [Math.abs(x[0] - y[0]), l];
        const other: Frac = add ? minus(less(x, y) ? y : x, less(x, y) ? x : y) : plus(x, y);
        const wrong = [across, tops, other];
        if (!distinct([answer, ...wrong])) continue;
        const unit = (f: Frac) => {
          if (story.unit[0] === 'pizza') return show(f);
          const [n, d] = simplest(f);
          return `${show(f)} ${n <= d ? story.unit[0] : story.unit[1]}`;
        };
        return {
          type: 'multiple_choice',
          prompt: story.text(raw(x), raw(y)),
          correct: unit(answer),
          wrong: wrong.map(unit) as [string, string, string],
          explanation: `${add ? 'Add' : 'Subtract'}: ${raw(x)} ${story.op} ${raw(y)}. Use the common denominator ${l}: ${text}. ${raw(rx)} ${story.op} ${raw(ry)} = ${result([add ? rx[0] + ry[0] : rx[0] - ry[0], l])}.`,
          hint: `Do the parts join together, or is one taken from the other? Then find a common denominator for ${x[1]} and ${y[1]}.`,
        };
      }
    },
  },
  {
    ...stories,
    id: 'math-5-fraction-word-problems.reasonable',
    dok: 3,
    difficultyTier: 'hard',
    tags: ['fractions', 'estimation', 'reasoning'],
    generate(r): FamilyItem {
      for (;;) {
        const [x, y] = unlikePair(r);
        const [big, small] = less(x, y) ? [y, x] : [x, y];
        // The claim adds the tops and the bottoms, as written, not simplified.
        const claim: Frac = [x[0] + y[0], x[1] + y[1]];
        if (same(claim, big) || same(claim, small)) continue;
        const name = r.pick(['Sam', 'Ava', 'Kai', 'Lena', 'Diego', 'Mei']);
        return {
          type: 'multiple_choice',
          prompt: `${name} says ${raw(x)} + ${raw(y)} = ${raw(claim)}. Without finding the exact sum, how can you tell this is wrong?`,
          correct: `${raw(claim)} is less than ${raw(big)}, but ${raw(big)} plus more must be greater than ${raw(big)}.`,
          wrong: [
            `${raw(claim)} has a greater denominator than both fractions, so it is too big.`,
            `${raw(claim)} is greater than 1, but the sum of two fractions less than 1 must be less than 1.`,
            `${raw(x)} and ${raw(y)} have different denominators, so they can't be added.`,
          ] as [string, string, string],
          explanation: `Adding ${raw(small)} to ${raw(big)} makes something bigger than ${raw(big)}. But ${raw(claim)} is less than ${raw(big)}, so it can't be the sum. Adding the numerators and the denominators is the mistake: the real sum is ${show(plus(x, y))}.`,
          hint: `Which of the two fractions is bigger? Compare ${raw(claim)} with it.`,
        };
      }
    },
  },
];
