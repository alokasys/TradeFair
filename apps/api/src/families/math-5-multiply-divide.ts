/**
 * Grade 5 multi-digit operations, built to the item specs in
 * content/specs/math/5/NBT.md:
 * - math-5-multiply-multidigit: CCSS 5.NBT.B.5;
 * - math-5-divide-two-digit: CCSS 5.NBT.B.6;
 * - math-5-decimals-operations gains division (5.NBT.B.7), which its stored
 *   questions never ask.
 * Wrong options come from the misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { withCommas } from './math-4-place-value.js';
import { decimal } from './math-5-decimals.js';

const NBT5 = 'CCSS.MATH.CONTENT.5.NBT.B.5';
const NBT6 = 'CCSS.MATH.CONTENT.5.NBT.B.6';
const NBT7 = 'CCSS.MATH.CONTENT.5.NBT.B.7';

const multiply = { version: 1, skillId: 'math-5-multiply-multidigit', subject: 'math' as const, gradeLevel: '5', standards: [NBT5] };
const divide = { version: 1, skillId: 'math-5-divide-two-digit', subject: 'math' as const, gradeLevel: '5', standards: [NBT6] };

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const c = withCommas;

/** A whole number with this many digits whose digits are all nonzero. */
const noZeros = (r: Rng, length: number) => Number(Array.from({ length }, () => r.int(1, 9)).join(''));

/** The rows of the standard algorithm: a times each digit of b, in its place, ones first. */
const partialProducts = (a: number, b: number) =>
  [...String(b)].reverse().map((d, i) => a * Number(d) * 10 ** i);

// Each story's larger number stays within what its context makes sense for.
const MULTIPLY_STORIES: { most: number; text: (big: number, small: number) => string }[] = [
  { most: 950, text: (big, small) => `A stadium has ${small} sections. Each section has ${c(big)} seats. How many seats are in the stadium?` },
  { most: 960, text: (big, small) => `A truck carries ${c(big)} bottles of water on each trip. It makes ${small} trips. How many bottles does it carry in all?` },
  { most: 2400, text: (big, small) => `A factory makes ${c(big)} toy cars each day. How many toy cars does it make in ${small} days?` },
  { most: 2500, text: (big, small) => `A school buys ${small} boxes of paper. Each box has ${c(big)} sheets. How many sheets does the school buy?` },
  { most: 1500, text: (big, small) => `A bakery bakes ${c(big)} rolls each week. How many rolls does it bake in ${small} weeks?` },
];

const DIVIDE_STORIES = [
  (total: number, d: number) => `A theater has ${c(total)} seats in rows of ${d}. How many rows of seats are there?`,
  (total: number, d: number) => `A school orders ${c(total)} pencils. They come in boxes of ${d}. How many boxes does the school get?`,
  (total: number, d: number) => `A farm packs ${c(total)} eggs into crates of ${d}. How many crates does it fill?`,
  (total: number, d: number) => `A club shares ${c(total)} stickers equally among ${d} members. How many stickers does each member get?`,
  (total: number, d: number) => `A ${d}-day bike trip covers ${c(total)} kilometers, the same distance each day. How many kilometers is that each day?`,
];

export const multiplyDivideFamilies: ItemFamily[] = [
  {
    ...multiply,
    id: 'math-5-multiply-multidigit.product',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['multiplication', 'standard-algorithm'],
    generate(r): FamilyItem {
      // 3 digits by 2, 4 digits by 2, or 3 digits by 3; the multiplier has no zeros.
      const [la, lb] = r.pick([[3, 2], [3, 2], [4, 2], [3, 3]] as const);
      const a = r.int(10 ** (la - 1), 10 ** la - 1);
      const b = noZeros(r, lb);
      const rows = partialProducts(a, b);
      const product = a * b;
      return {
        type: 'fill_blank',
        prompt: `${c(a)} × ${b} = ?`,
        answer: product,
        explanation: `Multiply ${c(a)} by each digit of ${b}, in its place: ${rows
          .map((row, i) => `${c(a)} × ${c(Number([...String(b)].reverse()[i]) * 10 ** i)} = ${c(row)}`)
          .join(', ')}. Then add the partial products: ${rows.map(c).join(' + ')} = ${c(product)}.`,
        hint: `Multiply ${c(a)} by the ones digit of ${b} first, then by the tens digit.`,
      };
    },
  },
  {
    ...multiply,
    id: 'math-5-multiply-multidigit.partial-products',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['multiplication', 'standard-algorithm', 'place-value'],
    generate(r): FamilyItem {
      for (;;) {
        const a = r.int(100, 999);
        const [tens, ones] = [r.int(1, 9), r.int(1, 9)];
        if (tens === ones) continue;
        const b = 10 * tens + ones;
        const pair = (x: number, y: number) => `${c(x)} and ${c(y)}`;
        const right = pair(a * ones, a * tens * 10);
        const wrong = [pair(a * ones, a * tens), pair(a * ones, a * tens * 100), pair(a * tens, a * ones * 10)];
        if (new Set([right, ...wrong]).size !== 4) continue;
        return {
          type: 'multiple_choice',
          prompt: `Which are the two partial products for ${a} × ${b}?`,
          correct: right,
          wrong: wrong as [string, string, string],
          explanation: `The ${ones} in ${b} is ${ones} one${ones === 1 ? '' : 's'}, so the first partial product is ${a} × ${ones} = ${c(a * ones)}. The ${tens} is ${tens} ten${tens === 1 ? '' : 's'}, or ${tens * 10}, so the second is ${a} × ${tens * 10} = ${c(a * tens * 10)}. Together they make ${a} × ${b} = ${c(a * b)}.`,
          hint: `What is the ${tens} in ${b} really worth?`,
        };
      }
    },
  },
  {
    ...multiply,
    id: 'math-5-multiply-multidigit.word-problem',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['multiplication', 'word-problem'],
    generate(r): FamilyItem {
      const story = r.pick(MULTIPLY_STORIES);
      const big = r.int(105, story.most);
      const small = r.int(12, 48);
      return {
        type: 'fill_blank',
        prompt: story.text(big, small),
        answer: big * small,
        explanation: `There are ${small} equal groups of ${c(big)}, so multiply: ${c(big)} × ${small} = ${c(big * small)}.`,
        hint: 'Are you joining equal groups? Write the multiplication first.',
      };
    },
  },
  {
    ...divide,
    id: 'math-5-divide-two-digit.quotient',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['division', 'two-digit-divisor'],
    generate(r): FamilyItem {
      for (;;) {
        const d = r.int(11, 99);
        // A zero inside the quotient now and then (105), the classic slip.
        const q = r.int(0, 4) === 0 ? 100 * r.int(1, 9) + r.int(1, 9) : r.int(12, 99);
        const n = q * d;
        if (n > 9999) continue;
        return {
          type: 'fill_blank',
          prompt: `${c(n)} ÷ ${d} = ?`,
          answer: q,
          explanation: `${c(n)} ÷ ${d} = ${q}, because ${d} × ${q} = ${c(n)}.${
            q >= 100 && Math.floor(q / 10) % 10 === 0 ? ` After the hundreds step, ${d} doesn't fit into what is left, so the quotient gets a 0 in the tens place.` : ''
          }`,
          hint: `Estimate first: about how many ${d}s are in ${c(n)}?`,
        };
      }
    },
  },
  {
    ...divide,
    id: 'math-5-divide-two-digit.partial-quotients',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['division', 'two-digit-divisor', 'place-value'],
    generate(r): FamilyItem {
      for (;;) {
        const d = r.int(12, 99);
        const q = r.int(21, 199);
        const n = q * d;
        // The first step takes away a round number of groups: the tens (or hundreds) of the quotient.
        const first = q >= 100 ? 100 : 10 * Math.floor(q / 10);
        const rest = q - first;
        if (n > 9999 || rest < 2) continue;
        const name = r.pick(NAMES);
        return {
          type: 'fill_blank',
          prompt: `To find ${c(n)} ÷ ${d}, ${name} first takes away ${first} groups of ${d}, which is ${c(first * d)}. That leaves ${c(n - first * d)}. How many more groups of ${d} are in ${c(n - first * d)}?`,
          answer: rest,
          explanation: `${d} × ${rest} = ${c(rest * d)}, so there are ${rest} more groups of ${d} in ${c(n - first * d)}. Altogether that is ${first} + ${rest} = ${q} groups, so ${c(n)} ÷ ${d} = ${q}.`,
          hint: `Estimate: about how many ${d}s make ${c(n - first * d)}?`,
        };
      }
    },
  },
  {
    ...divide,
    id: 'math-5-divide-two-digit.remainder',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['division', 'two-digit-divisor', 'remainder'],
    generate(r): FamilyItem {
      for (;;) {
        const d = r.int(11, 99);
        const q = r.int(11, 99);
        const rem = r.int(1, d - 1);
        const n = q * d + rem;
        if (n > 9999) continue;
        const show = (x: number, y: number) => `${x} R ${y}`;
        return {
          type: 'multiple_choice',
          prompt: `What is ${c(n)} ÷ ${d}, with a remainder?`,
          correct: show(q, rem),
          wrong: [show(q - 1, rem + d), show(q + 1, d - rem), show(q * 10, rem)] as [string, string, string],
          explanation: `${d} × ${q} = ${c(d * q)}, and ${c(n)} − ${c(d * q)} = ${rem}. ${rem} is less than ${d}, so no more groups of ${d} fit: the quotient is ${q} and the remainder is ${rem}.`,
          hint: `Estimate the quotient first. Then check: is the remainder less than ${d}?`,
        };
      }
    },
  },
  {
    ...divide,
    id: 'math-5-divide-two-digit.word-problem',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['division', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const d = r.int(12, 60);
        const q = r.int(12, 99);
        const total = q * d;
        if (total > 9999) continue;
        return {
          type: 'fill_blank',
          prompt: r.pick(DIVIDE_STORIES)(total, d),
          answer: q,
          explanation: `Split ${c(total)} into groups of ${d}: ${c(total)} ÷ ${d} = ${q}. Check: ${d} × ${q} = ${c(total)}.`,
          hint: `Which operation splits a total into equal groups? Estimate how many ${d}s are in ${c(total)}.`,
        };
      }
    },
  },
  {
    version: 1,
    skillId: 'math-5-decimals-operations',
    subject: 'math',
    gradeLevel: '5',
    standards: [NBT7],
    id: 'math-5-decimals-operations.divide',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['decimals', 'division'],
    generate(r): FamilyItem {
      // Quotients to hundredths, kept as whole numbers of hundredths.
      for (;;) {
        const kind = r.int(0, 2);
        let dividend: [number, number];
        let divisor: [number, number];
        let quotient: [number, number];
        if (kind === 0) {
          // A decimal by a whole number: 4.8 ÷ 6 = 0.8.
          const d = r.int(2, 9);
          const qh = r.int(2, 250);
          if (qh % 100 === 0) continue;
          [dividend, divisor, quotient] = [[qh * d, 2], [d, 0], [qh, 2]];
        } else if (kind === 1) {
          // A whole number by tenths: 6 ÷ 0.3 = 20.
          const t = r.int(2, 9);
          const q = r.int(2, 30);
          if ((q * t) % 10 !== 0) continue;
          [dividend, divisor, quotient] = [[(q * t) / 10, 0], [t, 1], [q, 0]];
        } else {
          // A decimal by tenths: 1.2 ÷ 0.4 = 3, 0.36 ÷ 0.4 = 0.9.
          const t = r.int(2, 9);
          const qt = r.int(2, 40);
          if (qt % 10 === 0) continue;
          [dividend, divisor, quotient] = [[qt * t, 2], [t, 1], [qt, 1]];
        }
        const show = ([m, p]: [number, number]) => decimal(m, p);
        const answer = show(quotient);
        // The point moved: one place either way, and two places whichever way stays within thousandths.
        const shifted = (s: number) => decimal(quotient[0], quotient[1] - s);
        const two = r.shuffle([2, -2]).find((s) => quotient[1] - s <= 3)!;
        const wrong = [shifted(1), shifted(-1), shifted(two)];
        if (wrong.some((w) => Number(w.replace(/,/g, '')) > 1000) || new Set([answer, ...wrong]).size !== 4) continue;
        const [x, y] = [show(dividend), show(divisor)];
        const why =
          kind === 0
            ? `${y} × ${answer} = ${x}`
            : `Multiply both numbers by 10 so that you divide by a whole number: ${x} ÷ ${y} = ${decimal(dividend[0], dividend[1] - 1)} ÷ ${divisor[0]} = ${answer}`;
        return {
          type: 'multiple_choice',
          prompt: `${x} ÷ ${y} = ?`,
          correct: answer,
          wrong: wrong as [string, string, string],
          explanation: kind === 0 ? `${why}, so ${x} ÷ ${y} = ${answer}.` : `${why}. Check: ${y} × ${answer} = ${x}.`,
          hint: `Estimate first: is the answer more or less than ${x}?`,
        };
      }
    },
  },
];
