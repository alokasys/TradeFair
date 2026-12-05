/**
 * math-3-arithmetic-patterns: CCSS 3.OA.D.9, built to the item spec in
 * content/specs/math/3/OA.md. Wrong options come from the misconceptions the
 * spec lists: generalizing from too few cases, and mixing up the even/odd
 * rules for sums and products. Absolute words stay in the prompts, where
 * they are the content, so they never point away from a choice.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const D9 = 'CCSS.MATH.CONTENT.3.OA.D.9';

const common = {
  version: 1,
  skillId: 'math-3-arithmetic-patterns',
  subject: 'math',
  gradeLevel: '3',
} as const;

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];

// Statements about one row of the multiplication table, n × 1 to n × 10.
// Lengths are kept close so the right one is never the longest by far.
const EVEN = 'Every one is even.';
const ODD = 'Every one is odd.';
const ALTERNATE = 'They go odd, even, odd, even.';
const EVEN_FIRST = 'They go even, odd, even, odd.';
const FIVE_OR_ZERO = 'Every one ends in 0 or 5.';
const endsIn = (n: number) => `Every one ends in ${n}.`;
const digitsAddTo = (sums: string) => `Each one's digits add to ${sums}.`;

/** What's true of the row, and the wrong options, each true of a few of its numbers at most. */
function rowStatements(n: number): { right: string[]; wrong: [string, string, string] } {
  if (n % 2 === 0) return { right: [EVEN], wrong: [endsIn(n), ODD, ALTERNATE] };
  if (n === 3) return { right: [ALTERNATE, digitsAddTo('3, 6 or 9')], wrong: [endsIn(3), EVEN, digitsAddTo('3 or 6')] };
  if (n === 5) return { right: [ALTERNATE, FIVE_OR_ZERO], wrong: [endsIn(5), EVEN, EVEN_FIRST] };
  if (n === 9) return { right: [ALTERNATE, digitsAddTo('9')], wrong: [endsIn(9), EVEN, EVEN_FIRST] };
  return { right: [ALTERNATE], wrong: [endsIn(n), EVEN, EVEN_FIRST] };
}

function rowExplanation(n: number, statement: string): string {
  if (statement === EVEN) {
    const groups = n === 2 ? '2 × a number is two equal groups of that number' : `${n} × a number is 2 × (${n / 2} × the number), so it splits into two equal groups`;
    return `${groups}. That makes every one even. Not every one ends in ${n}: ${n} × 2 = ${2 * n}.`;
  }
  if (statement === ALTERNATE) {
    return `${n} is odd, so adding ${n} again turns odd into even and even into odd: ${n}, ${2 * n}, ${3 * n}, ${4 * n} go odd, even, odd, even.`;
  }
  if (statement === FIVE_OR_ZERO) {
    return 'Adding 5 to a number that ends in 5 makes one that ends in 0, and adding 5 again makes one that ends in 5: 5, 10, 15, 20. So they end in 0 or 5, not always 5.';
  }
  if (n === 9) {
    return 'Each time you add 9, the tens digit goes up 1 and the ones digit goes down 1: 9, 18, 27, 36. So the digits keep adding to 9, all the way to 90.';
  }
  return 'The 3s are 3, 6, 9, 12, 15, 18, 21, 24, 27, 30. Their digits add to 3, 6, 9, 3, 6, 9, 3, 6, 9, 3.';
}

type Parity = 'even' | 'odd';
const parity = (n: number): Parity => (n % 2 === 0 ? 'even' : 'odd');
const other = (p: Parity): Parity => (p === 'even' ? 'odd' : 'even');

interface Claim {
  text: string;
  right: boolean;
  why: string;
}

const pickParity = (r: Rng, p: Parity) => (p === 'even' ? 2 * r.int(1, 5) : 2 * r.int(0, 4) + 1);

/** A claim about even and odd sums and products, or about a row's last digits; true or false at random. */
function makeClaim(r: Rng, wantRight: boolean): Claim {
  const kind = r.int(0, 6);
  if (kind <= 2) {
    // Sums: two odd, two even, or one of each.
    const [pa, pb]: [Parity, Parity] = kind === 0 ? ['odd', 'odd'] : kind === 1 ? ['even', 'even'] : ['odd', 'even'];
    const a = pickParity(r, pa);
    const b = pickParity(r, pb);
    const truth = parity(a + b);
    const said = wantRight ? truth : other(truth);
    const subject = kind === 0 ? 'two odd numbers' : kind === 1 ? 'two even numbers' : 'an odd number and an even number';
    const why = !wantRight
      ? `${a} + ${b} = ${a + b}, which is ${truth}.`
      : kind === 0
        ? `each odd number is pairs with 1 left over, and the two leftovers make one more pair. So the sum is even, like ${a} + ${b} = ${a + b}.`
        : kind === 1
          ? `numbers made only of pairs add up to only pairs. So the sum is even, like ${a} + ${b} = ${a + b}.`
          : `the even number is all pairs and the odd number has 1 left over, so the sum has 1 left over. It is odd, like ${a} + ${b} = ${a + b}.`;
    return { text: `the sum of ${subject} is always ${said}`, right: wantRight, why };
  }
  if (kind <= 4) {
    // Products: two odd numbers, or an even number times any number.
    const a = kind === 3 ? pickParity(r, 'odd') : pickParity(r, 'even');
    const b = kind === 3 ? pickParity(r, 'odd') : r.int(1, 9);
    const truth = parity(a * b);
    const said = wantRight ? truth : other(truth);
    const subject = kind === 3 ? 'an odd number times an odd number' : 'an even number times any number';
    const why = !wantRight
      ? `${a} × ${b} = ${a * b}, which is ${truth}.`
      : kind === 3
        ? `it is an odd number of groups, each with 1 left over after pairing, and an odd number of leftovers can't all pair up. So it is odd, like ${a} × ${b} = ${a * b}.`
        : `an even number of groups splits into two equal halves. So it is even, like ${a} × ${b} = ${a * b}.`;
    return { text: `${subject} is always ${said}`, right: wantRight, why };
  }
  if (kind === 5) {
    // k times any number: even when k is even; for an odd k, neither always even nor always odd.
    const k = r.int(2, 9);
    if (wantRight) {
      const even = 2 * r.int(1, 4);
      return {
        text: `${even} times any number is always even`,
        right: true,
        why:
          even === 2
            ? '2 × a number is two equal groups of that number, so it is even.'
            : `${even} × a number is 2 × (${even / 2} × the number): two equal groups, so it is even.`,
      };
    }
    const said: Parity = k % 2 === 0 ? 'odd' : r.pick(['even', 'odd'] as const);
    const counter = said === 'even' ? 1 : 2;
    return {
      text: `${k} times any number is always ${said}`,
      right: false,
      why: `${k} × ${counter} = ${k * counter}, which is ${parity(k * counter)}.`,
    };
  }
  // Last digits of the 5s and 10s.
  if (wantRight) {
    return r.int(0, 1) === 0
      ? { text: '10 times any number always ends in 0', right: true, why: '10 times a number is that many tens, so it ends in 0.' }
      : {
          text: '5 times any number always ends in 0 or 5',
          right: true,
          why: '5 times an even number is a number of tens, ending in 0, and 5 times an odd number is tens and one more 5.',
        };
  }
  return r.int(0, 1) === 0
    ? { text: '5 times any number always ends in 5', right: false, why: '5 × 2 = 10, which ends in 0.' }
    : { text: '5 times any number always ends in 0', right: false, why: '5 × 1 = 5, which ends in 5.' };
}

export const patternFamilies: ItemFamily[] = [
  {
    ...common,
    standards: [D9],
    id: 'math-3-arithmetic-patterns.continue',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['patterns'],
    generate(r): FamilyItem {
      const step = r.int(2, 10);
      const up = r.int(0, 3) > 0;
      // Half the rising patterns are a row of the multiplication table.
      const row = up && r.int(0, 1) === 0;
      const start = row ? step * r.int(1, Math.min(6, Math.floor(100 / step) - 4)) : up ? r.int(1, 100 - 4 * step) : r.int(4 * step, 100);
      const terms = [0, 1, 2, 3, 4].map((i) => (up ? start + i * step : start - i * step));
      const blank = r.int(1, 4);
      const answer = terms[blank]!;
      const before = terms[blank - 1]!;
      const shown = terms.map((t, i) => (i === blank ? '?' : String(t))).join(', ');
      return {
        type: 'fill_blank',
        prompt: `Find the missing number in the pattern: ${shown}.`,
        answer,
        explanation: `The numbers go ${up ? 'up' : 'down'} by ${step} each time, so the missing number is ${before} ${up ? '+' : '−'} ${step} = ${answer}.${row ? ` These are the ${step}s from the multiplication table.` : ''}`,
        hint: 'How much does the pattern change from one number to the next?',
      };
    },
  },
  {
    ...common,
    standards: [D9],
    id: 'math-3-arithmetic-patterns.table-pattern',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['patterns', 'multiplication-table'],
    generate(r): FamilyItem {
      const n = r.int(2, 9);
      const length = r.int(3, 4);
      const first = r.int(1, 11 - length);
      const shown = Array.from({ length }, (_, i) => n * (first + i));
      const { right, wrong } = rowStatements(n);
      const correct = r.pick(right);
      return {
        type: 'multiple_choice',
        prompt: `These are in the ${n}s row of the multiplication table: ${shown.join(', ')}. Which is true about every number from ${n} × 1 to ${n} × 10?`,
        correct,
        wrong,
        explanation: rowExplanation(n, correct),
        hint: `Check ${n} × 1 and ${n} × 2 too, not only the numbers shown.`,
      };
    },
  },
  {
    ...common,
    standards: [D9],
    id: 'math-3-arithmetic-patterns.who-is-right',
    dok: 3,
    difficultyTier: 'hard',
    tags: ['patterns', 'even-odd', 'reasoning'],
    generate(r): FamilyItem {
      const verdict = r.int(0, 3);
      const [want1, want2] = [
        [true, false],
        [false, true],
        [true, true],
        [false, false],
      ][verdict]!;
      const c1 = makeClaim(r, want1!);
      let c2 = makeClaim(r, want2!);
      while (c2.text === c1.text) c2 = makeClaim(r, want2!);
      const [n1, n2] = r.shuffle(NAMES);
      const options = [`${n1} is right, and ${n2} is not.`, `${n2} is right, and ${n1} is not.`, 'They are both right.', 'They are both wrong.'];
      return {
        type: 'multiple_choice',
        prompt: `${n1} says ${c1.text}. ${n2} says ${c2.text}. Who is right?`,
        correct: options[verdict]!,
        wrong: options.filter((_, i) => i !== verdict) as [string, string, string],
        explanation: `${n1} is ${c1.right ? 'right' : 'wrong'}: ${c1.why} ${n2} is ${c2.right ? 'right' : 'wrong'}: ${c2.why}`,
        hint: 'Try each one with a few numbers. One example that fails is enough to show a claim is wrong.',
      };
    },
  },
];
