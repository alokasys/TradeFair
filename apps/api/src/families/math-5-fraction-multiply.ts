/**
 * Grade 5 fractions as division and fraction multiplication, built to the
 * item specs in content/specs/math/5/NF.md:
 * - math-5-fraction-as-division: CCSS 5.NF.B.3;
 * - math-5-multiply-scaling: CCSS 5.NF.B.5;
 * - math-5-fraction-multiply-problems: CCSS 5.NF.B.6.
 * Wrong options come from the misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { type Frac, distinct, gcd, minus, plus, raw, same, show, simplest } from './math-5-fractions.js';

const NF3 = 'CCSS.MATH.CONTENT.5.NF.B.3';
const NF5 = 'CCSS.MATH.CONTENT.5.NF.B.5';
const NF6 = 'CCSS.MATH.CONTENT.5.NF.B.6';

const division = { version: 1, skillId: 'math-5-fraction-as-division', subject: 'math' as const, gradeLevel: '5', standards: [NF3] };
const scaling = { version: 1, skillId: 'math-5-multiply-scaling', subject: 'math' as const, gradeLevel: '5', standards: [NF5] };
const problems = { version: 1, skillId: 'math-5-fraction-multiply-problems', subject: 'math' as const, gradeLevel: '5', standards: [NF6] };

/** "an 8-meter rope", "a 37-pound sack". */
const article = (n: number) => (/^(8|11|18)/.test(String(n)) ? 'an' : 'a');

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const times = ([a, b]: Frac, [c, d]: Frac): Frac => simplest([a * c, b * d]);
const less = ([a, b]: Frac, [c, d]: Frac) => a * d < c * b;

/** Two whole numbers from 2 to 12 with no common factor, the first smaller or larger as asked. */
function coprime(r: Rng, smaller: boolean): [number, number] {
  for (;;) {
    const [a, b] = [r.int(2, 12), r.int(2, 12)];
    if (a !== b && gcd(a, b) === 1 && a < b === smaller) return [a, b];
  }
}

/** A unit after an amount: "3/4 of a pizza", "1 1/3 pizzas", "2 1/3 pounds", "3/7 pound". */
function amount(f: Frac, one: string, many: string, ofA: boolean): string {
  const [n, d] = simplest(f);
  if (n < d) return ofA ? `${show(f)} of a ${one}` : `${show(f)} ${one}`;
  return `${show(f)} ${n === d ? one : many}`;
}

const SHARE_SMALL: [string, string][] = [['pizza', 'pizzas'], ['sandwich', 'sandwiches'], ['pie', 'pies'], ['cake', 'cakes'], ['loaf of bread', 'loaves of bread']];
const SHARE_BIG: { unit: [string, string]; text: (a: number, b: number) => string }[] = [
  { unit: ['pound', 'pounds'], text: (a, b) => `${b} people share ${a} pounds of rice equally. How many pounds of rice does each person get?` },
  { unit: ['liter', 'liters'], text: (a, b) => `${b} campers share ${a} liters of water equally. How many liters does each camper get?` },
  { unit: ['meter', 'meters'], text: (a, b) => `${article(a) === 'an' ? 'An' : 'A'} ${a}-meter rope is cut into ${b} equal pieces. How long is each piece?` },
];

const GROUPS: { text: (total: number, f: string) => string }[] = [
  { text: (total, f) => `A class has ${total} students. ${f} of them ride the bus to school. How many students ride the bus?` },
  { text: (total, f) => `A bag holds ${total} marbles, and ${f} of the marbles are blue. How many blue marbles are in the bag?` },
  { text: (total, f) => `A book has ${total} pages. Kai has read ${f} of the book. How many pages has Kai read?` },
  { text: (total, f) => `A rope is ${total} feet long. Mei uses ${f} of the rope for a swing. How many feet of rope does Mei use?` },
  { text: (total, f) => `A farm has ${total} animals, and ${f} of them are chickens. How many chickens are on the farm?` },
];

const PARTS: { text: (name: string, x: string, y: string) => string; whole: string }[] = [
  { whole: 'pan', text: (name, x, y) => `${name} has ${x} of a pan of brownies left. ${name} gives ${y} of those brownies to friends. What fraction of the whole pan does ${name} give away?` },
  { whole: 'garden', text: (_name, x, y) => `${x} of a garden is planted with vegetables. ${y} of the vegetable part has tomatoes. What fraction of the whole garden has tomatoes?` },
  { whole: 'roll', text: (name, x, y) => `${name} has ${x} of a roll of ribbon. ${name} uses ${y} of that ribbon on a gift. What fraction of the whole roll is used on the gift?` },
  { whole: 'park', text: (_name, x, y) => `${x} of a park is a field. Soccer goals take up ${y} of the field. What fraction of the whole park do the goals take up?` },
];

// Each story keeps to the fractions and sizes its context uses: cups in halves to eighths, a movie under 3 hours.
const RECIPES: { unit: [string, string]; wholes: number; denominators: number[]; text: (m: string, k: number) => string }[] = [
  { unit: ['cup', 'cups'], wholes: 3, denominators: [2, 3, 4, 8], text: (m, k) => `A recipe uses ${m} cups of flour. How many cups of flour are needed for ${k} batches?` },
  { unit: ['mile', 'miles'], wholes: 4, denominators: [2, 3, 4, 5, 8, 10], text: (m, k) => `A trail is ${m} miles long. Zoe walks the trail ${k} times. How many miles does Zoe walk?` },
  { unit: ['hour', 'hours'], wholes: 2, denominators: [2, 3, 4, 6], text: (m, k) => `A movie is ${m} hours long. How many hours long are ${k} showings of the movie, one after another?` },
];

export const fractionMultiplyFamilies: ItemFamily[] = [
  {
    ...division,
    id: 'math-5-fraction-as-division.which-fraction',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['fractions', 'division'],
    generate(r): FamilyItem {
      for (;;) {
        const [a, b] = coprime(r, r.int(0, 2) > 0);
        const right: Frac = [a, b];
        const wrong: Frac[] = [[b, a], [1, b], [1, a]];
        if (!distinct([right, ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: `Which fraction is equal to ${a} ÷ ${b}?`,
          correct: raw(right),
          wrong: wrong.map(raw) as [string, string, string],
          explanation: `A fraction is a division: the numerator divided by the denominator. So ${a} ÷ ${b} = ${a}/${b}. Check: ${a}/${b} × ${b} = ${a}.`,
          hint: `Which number is being divided, and which number divides it?`,
        };
      }
    },
  },
  {
    ...division,
    id: 'math-5-fraction-as-division.times-back',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'division'],
    generate(r): FamilyItem {
      const [a, b] = coprime(r, r.int(0, 2) > 0);
      if (r.int(0, 1) === 0) {
        return {
          type: 'fill_blank',
          prompt: `${a}/${b} × ${b} = ?`,
          answer: a,
          explanation: `${a}/${b} is ${a} ÷ ${b}. Multiplying by ${b} undoes dividing by ${b}, so ${a}/${b} × ${b} = ${a}.`,
          hint: `${a}/${b} means ${a} divided by ${b}. What undoes dividing by ${b}?`,
        };
      }
      return {
        type: 'fill_blank',
        prompt: `${a} ÷ ? = ${a}/${b}`,
        answer: b,
        explanation: `A fraction is its numerator divided by its denominator, so ${a}/${b} = ${a} ÷ ${b}. The missing number is ${b}.`,
        hint: 'In a fraction, which number divides the other?',
      };
    },
  },
  {
    ...division,
    id: 'math-5-fraction-as-division.share',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'division', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        if (r.int(0, 1) === 0) {
          // Fewer things than people: each gets a fraction of one.
          const [a, b] = coprime(r, true);
          const [one, many] = r.pick(SHARE_SMALL);
          const right: Frac = [a, b];
          const wrong: Frac[] = [[b, a], [1, b], [1, a]];
          if (!distinct([right, ...wrong])) continue;
          return {
            type: 'multiple_choice',
            prompt: `${b} friends share ${a} ${many} equally. How much does each friend get?`,
            correct: amount(right, one, many, true),
            wrong: wrong.map((f) => amount(f, one, many, true)) as [string, string, string],
            explanation: `Each friend gets ${a} ÷ ${b} ${many}, and ${a} ÷ ${b} = ${a}/${b}. Picture cutting each ${one} into ${b} equal pieces: there are ${a * b} pieces, and each friend gets ${a} of them, which is ${a}/${b} of a ${one}.`,
            hint: `How many ${many} are shared, and by how many friends? Write it as a division.`,
          };
        }
        // More than there are people: each gets a mixed number.
        const [a, b] = coprime(r, false);
        const story = r.pick(SHARE_BIG);
        const [one, many] = story.unit;
        const right: Frac = [a, b];
        const q = Math.floor(a / b);
        const wrong: Frac[] = [[b, a], [q, 1], plus([q, 1], [a % b, a])];
        if (!distinct([right, ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: story.text(a, b),
          correct: amount(right, one, many, false),
          wrong: wrong.map((f) => amount(f, one, many, false)) as [string, string, string],
          explanation: `Each share is ${a} ÷ ${b} = ${a}/${b}. ${a} ÷ ${b} is ${q} with ${a % b} left over, and the ${a % b} left over is shared too: ${a % b}/${b} more each. So each gets ${show(right)} ${many}.`,
          hint: `Write the share as a division. Then share what is left over, too.`,
        };
      }
    },
  },
  {
    ...division,
    id: 'math-5-fraction-as-division.between',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'division', 'estimation'],
    generate(r): FamilyItem {
      for (;;) {
        const b = r.int(3, 12);
        const a = r.int(2 * b + 1, 9 * b);
        if (a % b === 0) continue;
        const q = Math.floor(a / b);
        const between = (lo: number) => `Between ${lo} and ${lo + 1}`;
        const story = r.int(0, 1) === 0;
        return {
          type: 'multiple_choice',
          prompt: story
            ? `${b} people share ${article(a)} ${a}-pound sack of rice equally. Each share is between which two whole numbers of pounds?`
            : `${a}/${b} is between which two whole numbers?`,
          correct: between(q),
          wrong: [between(q - 1), between(q + 1), between(0)] as [string, string, string],
          explanation: `${story ? `Each share is ${a} ÷ ${b} = ${a}/${b} pounds. ` : `${a}/${b} = ${a} ÷ ${b}. `}${b} × ${q} = ${b * q} and ${b} × ${q + 1} = ${b * (q + 1)}. ${a} is between them, so ${a} ÷ ${b} is between ${q} and ${q + 1}.`,
          hint: `Which multiples of ${b} come just before and just after ${a}?`,
        };
      }
    },
  },
  {
    ...scaling,
    id: 'math-5-multiply-scaling.compare-to-factor',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'multiplication', 'scaling'],
    generate(r): FamilyItem {
      const n = r.int(12, 480);
      const kind = r.pick(['less', 'less', 'greater', 'greater', 'equal'] as const);
      let f: Frac;
      if (kind === 'equal') {
        const k = r.int(2, 9);
        f = [k, k];
      } else {
        const [a, b] = coprime(r, kind === 'less');
        f = [a, b];
      }
      const fText = kind === 'greater' && r.int(0, 1) === 0 ? show(f) : raw(f);
      const product = r.int(0, 1) === 0 ? `${fText} × ${n}` : `${n} × ${fText}`;
      const choices = { less: `It is less than ${n}.`, greater: `It is greater than ${n}.`, equal: `It is equal to ${n}.` };
      const why = {
        less: `${fText} is less than 1, so ${product} is only part of ${n}.`,
        greater: `${fText} is greater than 1, so ${product} is ${n} plus another part of ${n}.`,
        equal: `${fText} is equal to 1, and 1 × ${n} = ${n}.`,
      };
      return {
        type: 'multiple_choice',
        prompt: `Without multiplying, how does ${product} compare with ${n}?`,
        correct: choices[kind],
        wrong: [...(['less', 'greater', 'equal'] as const).filter((k) => k !== kind).map((k) => choices[k]), 'You can’t tell without multiplying.'] as [string, string, string],
        explanation: `${why[kind]} ${choices[kind]}`,
        hint: `Is ${fText} less than 1, equal to 1, or greater than 1?`,
      };
    },
  },
  {
    ...scaling,
    id: 'math-5-multiply-scaling.which-product',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'multiplication', 'scaling'],
    generate(r): FamilyItem {
      for (;;) {
        const n = r.int(12, 96);
        const greater = r.int(0, 1) === 0;
        const k = r.int(2, 9);
        const one: Frac = [k, k];
        // The one fraction on the asked side of 1, against two on the other side and one equal to 1.
        const right: Frac = coprime(r, !greater);
        const others: Frac[] = [coprime(r, greater), coprime(r, greater), one];
        if (!distinct([right, ...others])) continue;
        const show1 = (f: Frac) => `${raw(f)} × ${n}`;
        return {
          type: 'multiple_choice',
          prompt: `Which product is ${greater ? 'greater' : 'less'} than ${n}?`,
          correct: show1(right),
          wrong: others.map(show1) as [string, string, string],
          explanation: `Multiplying ${n} by a fraction ${greater ? 'greater' : 'less'} than 1 makes a product ${greater ? 'greater' : 'less'} than ${n}. Only ${raw(right)} is ${greater ? 'greater' : 'less'} than 1. ${raw(one)} is equal to 1, so ${raw(one)} × ${n} = ${n}.`,
          hint: `Compare each fraction with 1.`,
        };
      }
    },
  },
  {
    ...scaling,
    id: 'math-5-multiply-scaling.times-one',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'equivalent-fractions', 'scaling'],
    generate(r): FamilyItem {
      const [a, b] = coprime(r, true);
      const k = r.int(2, 9);
      const [ka, kb] = [k * a, k * b];
      return {
        type: 'multiple_choice',
        prompt: `${a}/${b} × ${k}/${k} = ${ka}/${kb}. How does ${ka}/${kb} compare with ${a}/${b}?`,
        correct: `It is equal, because ${k}/${k} = 1.`,
        wrong: [
          `It is greater, because its numbers are bigger.`,
          `It is less, because its pieces are smaller.`,
          `It is ${k} times as big, because you multiplied by ${k}.`,
        ] as [string, string, string],
        explanation: `${k}/${k} = 1, and multiplying by 1 doesn't change a number. ${ka}/${kb} has ${k} times as many pieces, but each piece is 1/${k} as big, so ${ka}/${kb} = ${a}/${b}.`,
        hint: `What is ${k}/${k} equal to?`,
      };
    },
  },
  {
    ...problems,
    id: 'math-5-fraction-multiply-problems.of-a-group',
    dok: 2,
    difficultyTier: 'easy',
    tags: ['fractions', 'multiplication', 'word-problem'],
    generate(r): FamilyItem {
      const [a, b] = coprime(r, true);
      const total = b * r.int(2, Math.floor(100 / b));
      const answer = (total / b) * a;
      return {
        type: 'fill_blank',
        prompt: r.pick(GROUPS).text(total, `${a}/${b}`),
        answer,
        explanation: `Find ${a}/${b} of ${total}: ${a}/${b} × ${total}. ${total} ÷ ${b} = ${total / b}, so 1/${b} of ${total} is ${total / b}, and ${a}/${b} of it is ${a} × ${total / b} = ${answer}.`,
        hint: `First find 1/${b} of ${total}.`,
      };
    },
  },
  {
    ...problems,
    id: 'math-5-fraction-multiply-problems.part-of-part',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['fractions', 'multiplication', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        // Denominators up to 8, so the product's denominator stays small.
        const [b, d] = [r.pick([2, 3, 4, 5, 6, 8]), r.pick([2, 3, 4, 5, 6, 8])];
        const [a, c] = [r.int(1, b - 1), r.int(1, d - 1)];
        if (gcd(a, b) !== 1 || gcd(c, d) !== 1) continue;
        const [x, y]: [Frac, Frac] = [[a, b], [c, d]];
        const answer = times(y, x);
        const wrong: Frac[] = [simplest([a + c, b + d]), less(x, y) ? minus(y, x) : minus(x, y), simplest([a * d, b * c])];
        if (same(x, y) || !distinct([answer, ...wrong])) continue;
        const story = r.pick(PARTS);
        const name = r.pick(NAMES);
        return {
          type: 'multiple_choice',
          prompt: story.text(name, raw(x), raw(y)),
          correct: show(answer),
          wrong: wrong.map(show) as [string, string, string],
          explanation: `${raw(y)} of ${raw(x)} of the ${story.whole} is ${raw(y)} × ${raw(x)} = ${raw([a * c, b * d])}${raw([a * c, b * d]) === show(answer) ? '' : ` = ${show(answer)}`} of the whole ${story.whole}. "Of" a part means multiply.`,
          hint: `Is the second fraction a part of the whole ${story.whole}, or a part of the first part?`,
        };
      }
    },
  },
  {
    ...problems,
    id: 'math-5-fraction-multiply-problems.mixed-times-whole',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'mixed-numbers', 'multiplication', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const story = r.pick(RECIPES);
        const w = r.int(1, story.wholes);
        const d = r.pick(story.denominators);
        const n = r.int(1, d - 1);
        if (gcd(n, d) !== 1) continue;
        const k = r.int(2, 6);
        const m: Frac = [w * d + n, d];
        const answer = times(m, [k, 1]);
        const wrong: Frac[] = [plus([k * w, 1], [n, d]), plus([w + k, 1], [n, d]), times([n, d], [k, 1])];
        if (!distinct([answer, ...wrong])) continue;
        const [one, many] = story.unit;
        const unit = (f: Frac) => amount(f, one, many, false);
        return {
          type: 'multiple_choice',
          prompt: story.text(show(m), k),
          correct: unit(answer),
          wrong: wrong.map(unit) as [string, string, string],
          explanation: `Multiply ${show(m)} × ${k}. Multiply the whole number and the fraction: ${w} × ${k} = ${w * k}, and ${n}/${d} × ${k} = ${raw([n * k, d])}${raw([n * k, d]) === show([n * k, d]) ? '' : ` = ${show([n * k, d])}`}. Together that is ${show(answer)} ${many}.`,
          hint: `Both the whole number and the fraction get multiplied by ${k}.`,
        };
      }
    },
  },
];
