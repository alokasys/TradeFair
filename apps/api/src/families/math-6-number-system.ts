/**
 * Grade 6 computation, built to the item specs in content/specs/math/6/NS.md:
 * - math-6-long-division: CCSS 6.NS.B.2, multi-digit division with the
 *   standard algorithm;
 * - math-6-decimal-operations: CCSS 6.NS.B.3, the four operations on
 *   multi-digit decimals;
 * - math-6-gcf-lcm: CCSS 6.NS.B.4, greatest common factors to 100, least
 *   common multiples to 12, and factoring a sum with the distributive property.
 * Decimals are whole numbers of their smallest place (37.4 is [374, 1]), so no
 * answer depends on floating-point rounding. Wrong options come from the
 * misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { withCommas } from './math-4-place-value.js';
import { decimal } from './math-5-decimals.js';
import { gcd } from './math-5-fractions.js';

const NS2 = 'CCSS.MATH.CONTENT.6.NS.B.2';
const NS3 = 'CCSS.MATH.CONTENT.6.NS.B.3';
const NS4 = 'CCSS.MATH.CONTENT.6.NS.B.4';

const division = { version: 1, skillId: 'math-6-long-division', subject: 'math' as const, gradeLevel: '6', standards: [NS2] };
const decimals = { version: 1, skillId: 'math-6-decimal-operations', subject: 'math' as const, gradeLevel: '6', standards: [NS3] };
const factors = { version: 1, skillId: 'math-6-gcf-lcm', subject: 'math' as const, gradeLevel: '6', standards: [NS4] };

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const c = withCommas;

/** The standard algorithm in words: "24 goes into 87 3 times, leaving 15. Bring down the 1 to make 151. …" */
function longDivision(n: number, d: number): string {
  const digits = String(n);
  let i = 0;
  let part = 0;
  while (part < d) part = part * 10 + Number(digits[i++]);
  const lines: string[] = [];
  for (;;) {
    const k = Math.floor(part / d);
    const left = part - k * d;
    lines.push(`${d} goes into ${c(part)} ${k} ${k === 1 ? 'time' : 'times'}, leaving ${left}.`);
    if (i >= digits.length) return lines.join(' ');
    part = left * 10 + Number(digits[i]);
    lines.push(`Bring down the ${digits[i++]} to make ${c(part)}.`);
  }
}

type Dec = [number, number];
const show = ([m, p]: Dec) => decimal(m, p);
/** The same number with p places: [374, 1] at 3 places is 37400 thousandths. */
const at = ([m, p]: Dec, places: number) => m * 10 ** (places - p);
/** A decimal with exactly p places whose last digit isn't 0, from lo to hi. */
function decimalWith(r: Rng, p: number, lo: number, hi: number): Dec {
  for (;;) {
    const m = r.int(lo * 10 ** p, hi * 10 ** p);
    if (p === 0 || m % 10 !== 0) return [m, p];
  }
}

const factorList = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((f) => n % f === 0);
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
const multiplesTo = (n: number, last: number) => Array.from({ length: last / n }, (_, i) => (i + 1) * n);

const DIVISION_STORIES: { kind: 'up' | 'down' | 'left' | 'exact'; text: (name: string, n: number, d: number) => string }[] = [
  { kind: 'up', text: (_, n, d) => `A ferry carries ${d} cars on each trip. How many trips does it take to carry ${c(n)} cars?` },
  { kind: 'up', text: (_, n, d) => `${c(n)} fans are going to a game on buses that hold ${d} people each. How many buses are needed?` },
  { kind: 'down', text: (_, n, d) => `A factory packs ${c(n)} markers into boxes of ${d}. How many boxes can it fill completely?` },
  { kind: 'down', text: (name, n, d) => `${name} has ${c(n)} beads and needs ${d} beads for each bracelet. How many bracelets can ${name} make?` },
  { kind: 'left', text: (name, n, d) => `${name} puts ${c(n)} cookies into tins of ${d}, filling as many tins as possible. How many cookies are left over?` },
  { kind: 'left', text: (_, n, d) => `A library shelves ${c(n)} books, ${d} on each shelf, filling as many shelves as possible. How many books are left over?` },
  { kind: 'exact', text: (_, n, d) => `A school raised ${c(n)} dollars to share equally among ${d} classes. How many dollars does each class get?` },
  { kind: 'exact', text: (_, n, d) => `A ${d}-day road trip covers ${c(n)} miles, the same distance each day. How many miles is that each day?` },
];

const GCF_STORIES = [
  (name: string, a: number, b: number) =>
    `${name} has ${a} pencils and ${b} erasers to put into gift bags. Every bag must be the same, with nothing left over. What is the greatest number of bags ${name} can make?`,
  (_: string, a: number, b: number) =>
    `A florist has ${a} roses and ${b} tulips. She makes bunches that are all the same, using every flower. What is the greatest number of bunches she can make?`,
  (_: string, a: number, b: number) =>
    `A coach has ${a} boys and ${b} girls to split into teams. Every team must have the same number of boys and the same number of girls. What is the greatest number of teams?`,
];

const LCM_STORIES = [
  (_: string, a: number, b: number) =>
    `Hot dogs come in packs of ${a} and buns in packs of ${b}. What is the smallest number of hot dogs you can buy to have exactly one bun for each?`,
  (_: string, a: number, b: number) =>
    `One light blinks every ${a} seconds and another every ${b} seconds. They just blinked together. In how many seconds will they next blink together?`,
  (name: string, a: number, b: number) =>
    `${name} waters the ferns every ${a} days and the cactus every ${b} days. Both were watered today. In how many days will both be watered on the same day again?`,
];

export const numberSystemFamilies: ItemFamily[] = [
  {
    ...division,
    id: 'math-6-long-division.quotient',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['division', 'standard-algorithm'],
    generate(r): FamilyItem {
      for (;;) {
        // Two-digit divisors with three-digit quotients, or three-digit divisors with two- or three-digit ones.
        const big = r.int(0, 3) === 0;
        const d = big ? r.int(101, 499) : r.int(12, 99);
        const q = big ? r.int(12, 199) : r.int(102, 999);
        const n = d * q;
        // A quotient with a 0 digit has its own family.
        if (n < 1000 || n > 99_999 || String(q).includes('0')) continue;
        return {
          type: 'fill_blank',
          prompt: `${c(n)} ÷ ${d} = ?`,
          answer: q,
          explanation: `${longDivision(n, d)} So ${c(n)} ÷ ${d} = ${c(q)}. Check: ${d} × ${c(q)} = ${c(n)}.`,
          hint: `Start on the left: how many times does ${d} go into the first digits of ${c(n)}?`,
        };
      }
    },
  },
  {
    ...division,
    id: 'math-6-long-division.zero-in-quotient',
    dok: 1,
    difficultyTier: 'hard',
    tags: ['division', 'standard-algorithm', 'place-value'],
    generate(r): FamilyItem {
      for (;;) {
        const d = r.int(12, 99);
        const [a, b, e] = [r.int(1, 9), r.int(1, 9), r.int(1, 9)];
        // a0b, or ab0e: a 0 in the quotient where the divisor doesn't go into the part brought down.
        const short = r.int(0, 1) === 0;
        const digits = short ? `${a}0${b}` : `${a}${b}0${e}`;
        const q = Number(digits);
        const n = d * q;
        if (n > 99_999) continue;
        // The 0 left out, the 0 written at the end instead, and a 0 too many.
        const wrong = [digits.replace('0', ''), `${digits.replace('0', '')}0`, `${digits}0`].map((w) => c(Number(w)));
        return {
          type: 'multiple_choice',
          prompt: `${c(n)} ÷ ${d} = ?`,
          correct: c(q),
          wrong: wrong as [string, string, string],
          explanation: `${longDivision(n, d)} So ${c(n)} ÷ ${d} = ${c(q)}. Check: ${d} × ${c(q)} = ${c(n)}.`,
          hint: 'Each time you bring down a digit, write a digit in the quotient, even when it is 0.',
        };
      }
    },
  },
  {
    ...division,
    id: 'math-6-long-division.word-problem',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['division', 'standard-algorithm', 'word-problem', 'remainders'],
    generate(r): FamilyItem {
      for (;;) {
        const story = r.pick(DIVISION_STORIES);
        const d = r.int(12, 99);
        const n = r.int(1000, 60_000);
        const [q, left] = [Math.floor(n / d), n % d];
        if ((story.kind === 'exact') !== (left === 0)) continue;
        const name = r.pick(NAMES);
        const answer = { up: q + 1, down: q, left, exact: q }[story.kind];
        const what = {
          up: `The ${left} left over still need one more, so the answer is ${c(q)} + 1 = ${c(answer)}.`,
          down: `The ${left} left over can't fill another one, so the answer is ${c(answer)}.`,
          left: `The remainder is what's left over: ${answer}.`,
          exact: `There is no remainder, so the answer is ${c(answer)}.`,
        }[story.kind];
        return {
          type: 'fill_blank',
          prompt: story.text(name, n, d),
          answer,
          explanation: `${c(n)} ÷ ${d} = ${c(q)}${left ? ` remainder ${left}` : ''}, because ${d} × ${c(q)} = ${c(d * q)}${left ? ` and ${c(n)} − ${c(d * q)} = ${left}` : ''}. ${what}`,
          hint: 'Divide, then decide what the remainder means in the story.',
        };
      }
    },
  },
  {
    ...decimals,
    id: 'math-6-decimal-operations.add-subtract',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['decimals', 'addition', 'subtraction', 'standard-algorithm'],
    generate(r): FamilyItem {
      for (;;) {
        const [pa, pb] = r.shuffle([r.int(0, 1), r.int(2, 3)]);
        const a = decimalWith(r, pa!, 1, 99);
        const b = decimalWith(r, pb!, 1, 99);
        const add = r.int(0, 1) === 0;
        const places = Math.max(pa!, pb!);
        const [x, y] = [at(a, places), at(b, places)];
        if (!add && x <= y) continue;
        const right: Dec = [add ? x + y : x - y, places];
        // Lining up the last digits instead of the points, then placing the point for the longer or the shorter number.
        const lined = add ? a[0] + b[0] : a[0] - b[0];
        const pool: Dec[] = [
          [lined, places],
          [lined, Math.min(pa!, pb!)],
          [right[0] * 10, places],
          [right[0], places + 1],
        ];
        const texts = r.shuffle(pool.filter(([m, p]) => m > 0 && m < 1000 * 10 ** p).map(show)).filter((t, i, all) => t !== show(right) && all.indexOf(t) === i);
        if (texts.length < 3) continue;
        const op = add ? '+' : '−';
        const padded = (v: Dec) => decimal(at(v, places), places, true);
        return {
          type: 'multiple_choice',
          prompt: `${show(a)} ${op} ${show(b)} = ?`,
          correct: show(right),
          wrong: texts.slice(0, 3) as [string, string, string],
          explanation: `Line up the decimal points, writing zeros where a number has fewer places: ${padded(a)} ${op} ${padded(b)}. Then ${add ? 'add' : 'subtract'} place by place: ${show(a)} ${op} ${show(b)} = ${show(right)}.`,
          hint: 'Line up the decimal points, not the last digits.',
        };
      }
    },
  },
  {
    ...decimals,
    id: 'math-6-decimal-operations.multiply',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['decimals', 'multiplication', 'standard-algorithm'],
    generate(r): FamilyItem {
      for (;;) {
        const a = decimalWith(r, r.int(1, 2), 1, 60);
        const b = decimalWith(r, r.int(1, 2), 0, 9);
        if (b[0] < 2) continue;
        const places = a[1] + b[1];
        const product: Dec = [a[0] * b[0], places];
        // The point one or two places off, from counting the decimal places wrong.
        const texts = [1, -1, 2, -2]
          .map((s) => show([product[0], places + s]))
          .filter((t, i, all) => t !== show(product) && all.indexOf(t) === i && Number(t.replace(/,/g, '')) <= 100_000);
        if (texts.length < 3) continue;
        return {
          type: 'multiple_choice',
          prompt: `${show(a)} × ${show(b)} = ?`,
          correct: show(product),
          wrong: r.shuffle(texts).slice(0, 3) as [string, string, string],
          explanation: `Multiply as if there were no decimal points: ${c(a[0])} × ${c(b[0])} = ${c(product[0])}. The factors have ${a[1]} + ${b[1]} = ${places} decimal places, so the product has ${places}: ${show(a)} × ${show(b)} = ${show(product)}.`,
          hint: `Estimate first: is the product more or less than ${show(a)}?`,
        };
      }
    },
  },
  {
    ...decimals,
    id: 'math-6-decimal-operations.divide',
    dok: 1,
    difficultyTier: 'hard',
    tags: ['decimals', 'division', 'standard-algorithm'],
    generate(r): FamilyItem {
      for (;;) {
        const divisor = decimalWith(r, r.int(1, 2), 0, 9);
        if (divisor[0] < 2) continue;
        const quotient = decimalWith(r, r.int(0, 1), 2, 90);
        const dividend: Dec = [divisor[0] * quotient[0], divisor[1] + quotient[1]];
        // Moving the point in only one of the numbers puts the quotient's point one or two places off.
        const texts = [1, -1, 2, -2]
          .map((s) => show([quotient[0], quotient[1] + s]))
          .filter((t, i, all) => t !== show(quotient) && all.indexOf(t) === i && Number(t.replace(/,/g, '')) <= 100_000);
        if (texts.length < 3) continue;
        const k = divisor[1];
        const [x, y] = [show(dividend), show(divisor)];
        return {
          type: 'multiple_choice',
          prompt: `${x} ÷ ${y} = ?`,
          correct: show(quotient),
          wrong: r.shuffle(texts).slice(0, 3) as [string, string, string],
          explanation: `Move the decimal point ${k} ${k === 1 ? 'place' : 'places'} to the right in both numbers, so you divide by a whole number: ${x} ÷ ${y} = ${decimal(dividend[0], dividend[1] - k)} ÷ ${c(divisor[0])} = ${show(quotient)}. Check: ${y} × ${show(quotient)} = ${x}.`,
          hint: 'Move the decimal point the same number of places in both numbers, so that you divide by a whole number.',
        };
      }
    },
  },
  {
    ...factors,
    id: 'math-6-gcf-lcm.gcf',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['factors', 'greatest-common-factor'],
    generate(r): FamilyItem {
      for (;;) {
        const g = r.int(0, 7) === 0 ? 1 : r.int(2, 25);
        const [a, b] = [g * r.int(1, 12), g * r.int(1, 12)];
        if (a === b || a > 100 || b > 100 || a < 6 || b < 6 || gcd(a, b) !== g) continue;
        return {
          type: 'fill_blank',
          prompt: `What is the greatest common factor of ${a} and ${b}?`,
          answer: g,
          explanation: `The factors of ${a} are ${factorList(a).join(', ')}. The factors of ${b} are ${factorList(b).join(', ')}. The greatest number in both lists is ${g}.`,
          hint: `List the factors of ${a} and of ${b}.`,
        };
      }
    },
  },
  {
    ...factors,
    id: 'math-6-gcf-lcm.lcm',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['multiples', 'least-common-multiple'],
    generate(r): FamilyItem {
      for (;;) {
        const [a, b] = [r.int(2, 12), r.int(2, 12)];
        if (a === b) continue;
        const m = lcm(a, b);
        return {
          type: 'fill_blank',
          prompt: `What is the least common multiple of ${a} and ${b}?`,
          answer: m,
          explanation: `The multiples of ${a} are ${multiplesTo(a, m).join(', ')}, …. The multiples of ${b} are ${multiplesTo(b, m).join(', ')}, …. The first number in both lists is ${m}.`,
          hint: `List the multiples of ${Math.max(a, b)} until you reach one that ${Math.min(a, b)} also goes into.`,
        };
      }
    },
  },
  {
    ...factors,
    id: 'math-6-gcf-lcm.distributive',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['factors', 'greatest-common-factor', 'distributive-property'],
    generate(r): FamilyItem {
      for (;;) {
        const g = r.int(2, 12);
        const [x, y] = [r.int(1, 12), r.int(1, 12)];
        const [a, b] = [g * x, g * y];
        if (x === y || gcd(x, y) !== 1 || a > 100 || b > 100) continue;
        const smaller = factorList(g).filter((f) => f > 1 && f < g);
        const h = smaller.length ? r.pick(smaller) : 0;
        // A common factor that isn't the greatest, dividing only one number, multiplying inside, and adding the factor on.
        const pool = [...(h ? [`${h}(${a / h} + ${b / h})`] : []), `${g}(${x} + ${b})`, `${g}(${a} + ${y})`, `${g}(${x} × ${y})`, `${g} + (${x} + ${y})`];
        const wrong = r.shuffle(pool).slice(0, 3);
        return {
          type: 'multiple_choice',
          prompt: `Use the greatest common factor of ${a} and ${b} to write ${a} + ${b} as a product. Which is it?`,
          correct: `${g}(${x} + ${y})`,
          wrong: wrong as [string, string, string],
          explanation: `The greatest common factor of ${a} and ${b} is ${g}. ${a} = ${g} × ${x} and ${b} = ${g} × ${y}, so ${a} + ${b} = ${g} × ${x} + ${g} × ${y} = ${g}(${x} + ${y}). ${x} and ${y} have no common factor but 1.`,
          hint: `What is the greatest number that divides both ${a} and ${b}?`,
        };
      }
    },
  },
  {
    ...factors,
    id: 'math-6-gcf-lcm.word-problem',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['factors', 'multiples', 'word-problem'],
    generate(r): FamilyItem {
      const name = r.pick(NAMES);
      if (r.int(0, 1) === 0) {
        for (;;) {
          const g = r.int(2, 12);
          const [x, y] = [r.int(2, 9), r.int(2, 9)];
          if (x === y || gcd(x, y) !== 1) continue;
          const [a, b] = [g * x, g * y];
          return {
            type: 'fill_blank',
            prompt: r.pick(GCF_STORIES)(name, a, b),
            answer: g,
            explanation: `The number of groups must divide both ${a} and ${b}, and the greatest one is wanted: the greatest common factor. The factors of ${a} are ${factorList(a).join(', ')}, and the factors of ${b} are ${factorList(b).join(', ')}. The greatest in both lists is ${g}, so the answer is ${g}.`,
            hint: 'Is the answer a factor of both numbers, or a multiple of both?',
          };
        }
      }
      for (;;) {
        const [a, b] = [r.int(2, 12), r.int(2, 12)];
        const m = lcm(a, b);
        if (a === b || m === a || m === b) continue;
        return {
          type: 'fill_blank',
          prompt: r.pick(LCM_STORIES)(name, a, b),
          answer: m,
          explanation: `The answer must be a multiple of both ${a} and ${b}, and the smallest one is wanted: the least common multiple. The multiples of ${a} are ${multiplesTo(a, m).join(', ')}, …, and the multiples of ${b} are ${multiplesTo(b, m).join(', ')}, …. The first number in both lists is ${m}, so the answer is ${m}.`,
          hint: 'Is the answer a factor of both numbers, or a multiple of both?',
        };
      }
    },
  },
];
