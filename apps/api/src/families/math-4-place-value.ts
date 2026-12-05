/**
 * math-4-place-value-times-ten: CCSS 4.NBT.A.1, built to the item spec in
 * content/specs/math/4/NBT.md. A digit in one place is worth ten times what
 * it is worth in the place to its right. Wrong options come from the
 * misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const NBT1 = 'CCSS.MATH.CONTENT.4.NBT.A.1';

const common = {
  version: 1,
  skillId: 'math-4-place-value-times-ten',
  subject: 'math' as const,
  gradeLevel: '4',
  standards: [NBT1],
};

const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];

/** 3400 → "3,400": grade 4 writes numbers of 1,000 or more with commas. */
export const withCommas = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const pow10 = (k: number) => 10 ** k;
const timesText = (ratio: number) => `${withCommas(ratio)} times`;

/** How far apart two places are: next door most often, as the standard says, sometimes two or three places. */
const gap = (r: Rng) => r.pick([1, 1, 1, 1, 1, 1, 2, 2, 2, 3]);

/**
 * A number with `length` digits whose digit at each place in `at` (0 = ones)
 * is `d`, and whose other digits are never `d`; the first digit isn't 0.
 */
function numberWith(r: Rng, length: number, d: number, at: number[]): number {
  let n = 0;
  for (let place = length - 1; place >= 0; place--) {
    let digit = d;
    if (!at.includes(place)) {
      const choices = Array.from({ length: 10 }, (_, i) => i).filter((x) => x !== d && (place !== length - 1 || x !== 0));
      digit = r.pick(choices);
    }
    n = n * 10 + digit;
  }
  return n;
}

export const placeValueFamilies: ItemFamily[] = [
  {
    ...common,
    id: 'math-4-place-value-times-ten.times-ten',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['place-value', 'multiply-by-10'],
    generate(r): FamilyItem {
      const n = r.int(12, 9999);
      if (r.int(0, 1) === 0) {
        return {
          type: 'fill_blank',
          prompt: `10 × ${withCommas(n)} = ?`,
          answer: 10 * n,
          explanation: `Times 10, each digit moves one place to the left, so it is worth 10 times as much: 10 × ${withCommas(n)} = ${withCommas(10 * n)}.`,
          hint: 'When you multiply by 10, which way does each digit move?',
        };
      }
      return {
        type: 'fill_blank',
        prompt: `${withCommas(10 * n)} ÷ 10 = ?`,
        answer: n,
        explanation: `Divided by 10, each digit moves one place to the right: ${withCommas(10 * n)} ÷ 10 = ${withCommas(n)}, because 10 × ${withCommas(n)} = ${withCommas(10 * n)}.`,
        hint: 'What number times 10 makes this number?',
      };
    },
  },
  {
    ...common,
    id: 'math-4-place-value-times-ten.how-many-times',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['place-value'],
    generate(r): FamilyItem {
      const g = gap(r);
      const length = r.int(Math.max(4, g + 1), 6);
      const low = r.int(0, length - 1 - g);
      const high = low + g;
      const d = r.int(1, 9);
      const n = numberWith(r, length, d, [high, low]);
      const ratio = pow10(g);
      return {
        type: 'multiple_choice',
        prompt: `In ${withCommas(n)}, the first ${d} is worth how many times as much as the second ${d}?`,
        correct: timesText(ratio),
        wrong: [...[10, 100, 1000].filter((x) => x !== ratio).map(timesText), 'The same amount'] as [string, string, string],
        explanation: `The first ${d} is in the ${PLACES[high]} place, so it is worth ${withCommas(d * pow10(high))}. The second ${d} is in the ${PLACES[low]} place, so it is worth ${withCommas(d * pow10(low))}. ${withCommas(d * pow10(high))} ÷ ${withCommas(d * pow10(low))} = ${withCommas(ratio)}.`,
        hint: `What is each ${d} worth? Name its place first.`,
      };
    },
  },
  {
    ...common,
    id: 'math-4-place-value-times-ten.which-number',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['place-value'],
    generate(r): FamilyItem {
      const d = r.int(1, 9);
      // The given digit's place, and the place ten times it.
      const place = r.int(0, 3);
      const target = place + 1;
      const length = r.int(Math.max(4, target + 2), 6);
      const given = numberWith(r, length, d, [place]);
      // Wrong numbers put the digit where the misconceptions land: the same
      // place, a hundred times, or a tenth (if there's a place to the right).
      const wrongPlaces = r.shuffle([place, target + 1, ...(place > 0 ? [place - 1] : [target + 2])]).slice(0, 3);
      for (;;) {
        const right = numberWith(r, length, d, [target]);
        const wrong = wrongPlaces.map((p) => numberWith(r, length, d, [p]));
        const all = [given, right, ...wrong];
        if (new Set(all).size !== all.length) continue;
        return {
          type: 'multiple_choice',
          prompt: `In which number is the ${d} worth 10 times as much as the ${d} in ${withCommas(given)}?`,
          correct: withCommas(right),
          wrong: wrong.map(withCommas) as [string, string, string],
          explanation: `In ${withCommas(given)}, the ${d} is in the ${PLACES[place]} place, so it is worth ${withCommas(d * pow10(place))}. 10 times that is ${withCommas(d * pow10(target))}, so the ${d} must be in the ${PLACES[target]} place, as in ${withCommas(right)}.`,
          hint: `What is the ${d} in ${withCommas(given)} worth?`,
        };
      }
    },
  },
  {
    ...common,
    id: 'math-4-place-value-times-ten.divide-places',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['place-value', 'division'],
    generate(r): FamilyItem {
      const d = r.int(1, 9);
      const g = gap(r);
      const low = r.int(0, 5 - g);
      const high = low + g;
      const [big, small] = [d * pow10(high), d * pow10(low)];
      const unit = (k: number) => (k === 0 ? 'one' : PLACES[k]!.replace(/s$/, ''));
      const many = (k: number) => (d === 1 ? unit(k) : k === 0 ? 'ones' : PLACES[k]);
      return {
        type: 'fill_blank',
        prompt: `${withCommas(big)} ÷ ${withCommas(small)} = ?`,
        answer: pow10(g),
        explanation: `${withCommas(big)} is ${d} ${many(high)} and ${withCommas(small)} is ${d} ${many(low)}. One ${unit(high)} is ${withCommas(pow10(g))} ${many(low)}, so ${withCommas(big)} ÷ ${withCommas(small)} = ${withCommas(pow10(g))}.`,
        hint: `Name the place of the ${d} in each number.`,
      };
    },
  },
];
