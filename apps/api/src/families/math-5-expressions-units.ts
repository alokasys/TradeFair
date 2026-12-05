/**
 * Grade 5 expressions and measurement units, built to the item specs in
 * content/specs/math/5/OA.md and MD.md:
 * - math-5-write-expressions: CCSS 5.OA.A.2;
 * - math-5-convert-units: CCSS 5.MD.A.1.
 * Wrong options come from the misconceptions the specs list.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { withCommas } from './math-4-place-value.js';
import { decimal } from './math-5-decimals.js';

const OA2 = 'CCSS.MATH.CONTENT.5.OA.A.2';
const MD1 = 'CCSS.MATH.CONTENT.5.MD.A.1';

const expressions = {
  version: 1,
  skillId: 'math-5-write-expressions',
  subject: 'math' as const,
  gradeLevel: '5',
  standards: [OA2],
};
const units = {
  version: 1,
  skillId: 'math-5-convert-units',
  subject: 'math' as const,
  gradeLevel: '5',
  standards: [MD1],
};

const c = withCommas;

/** A two-step calculation: the first step joins a and b, the second applies k to the result. */
type Steps = { first: '+' | '−'; second: '×' | '÷'; a: number; b: number; k: number };

const FIRST = {
  '+': (a: number, b: number) => `add ${a} and ${b}`,
  '−': (a: number, b: number) => `subtract ${b} from ${a}`,
};
const SECOND = { '×': (k: number) => `multiply by ${k}`, '÷': (k: number) => `divide by ${k}` };

/** "Add 8 and 7, then multiply by 2." */
const inWords = (s: Steps) =>
  `${FIRST[s.first](s.a, s.b)[0]!.toUpperCase()}${FIRST[s.first](s.a, s.b).slice(1)}, then ${SECOND[s.second](s.k)}.`;
/** "2 × (8 + 7)" or "(15 − 3) ÷ 4": the first step in parentheses. */
const asExpression = (s: Steps) =>
  s.second === '×' ? `${s.k} × (${s.a} ${s.first} ${s.b})` : `(${s.a} ${s.first} ${s.b}) ÷ ${s.k}`;

function steps(r: Rng): Steps {
  const first = r.pick(['+', '−'] as const);
  const second = r.pick(['×', '÷'] as const);
  const k = r.int(2, 9);
  for (;;) {
    // a > b, so subtracting the other way round never comes up, even in a wrong choice.
    const [a, b] = [r.int(3, 40), r.int(2, 30)];
    if (a <= b || a === k || b === k) continue;
    const inner = first === '+' ? a + b : a - b;
    if (second === '÷' && (inner % k !== 0 || inner <= k)) continue;
    return { first, second, a, b, k };
  }
}

/** Conversions within one system, bigger unit first: 1 foot = 12 inches. */
const CONVERSIONS: { big: [string, string]; small: [string, string]; per: number }[] = [
  { big: ['foot', 'feet'], small: ['inch', 'inches'], per: 12 },
  { big: ['yard', 'yards'], small: ['foot', 'feet'], per: 3 },
  { big: ['hour', 'hours'], small: ['minute', 'minutes'], per: 60 },
  { big: ['gallon', 'gallons'], small: ['quart', 'quarts'], per: 4 },
  { big: ['pound', 'pounds'], small: ['ounce', 'ounces'], per: 16 },
  { big: ['meter', 'meters'], small: ['centimeter', 'centimeters'], per: 100 },
  { big: ['kilogram', 'kilograms'], small: ['gram', 'grams'], per: 1000 },
  { big: ['kilometer', 'kilometers'], small: ['meter', 'meters'], per: 1000 },
  { big: ['liter', 'liters'], small: ['milliliter', 'milliliters'], per: 1000 },
];
const METRIC = CONVERSIONS.filter((x) => [100, 1000].includes(x.per));
const plural = (n: number, [one, many]: [string, string]) => `${c(n)} ${n === 1 ? one : many}`;

const STORIES: { conversion: number; text: (whole: number, part: number) => string }[] = [
  {
    conversion: 1,
    text: (whole, part) =>
      `A ribbon is ${whole} yards long. Ana cuts off ${part} feet. How many feet of ribbon are left?`,
  },
  {
    conversion: 0,
    text: (whole, part) =>
      `A board is ${whole} feet long. Leo saws off ${part} inches. How many inches long is the board now?`,
  },
  {
    conversion: 2,
    text: (whole, part) =>
      `A movie night lasts ${whole} hours. The first movie takes ${part} minutes. How many minutes are left?`,
  },
  {
    conversion: 3,
    text: (whole, part) =>
      `A tank holds ${whole} gallons of water. Maya pours out ${part} quarts. How many quarts are left in the tank?`,
  },
  {
    conversion: 4,
    text: (whole, part) =>
      `A bag of flour weighs ${whole} pounds. A baker uses ${part} ounces. How many ounces of flour are left?`,
  },
  {
    conversion: 6,
    text: (whole, part) =>
      `A box of nails weighs ${whole} kilograms. Omar uses ${part} grams of nails. How many grams are left?`,
  },
];

export const expressionUnitFamilies: ItemFamily[] = [
  {
    ...expressions,
    id: 'math-5-write-expressions.words-to-expression',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['expressions', 'parentheses'],
    generate(r): FamilyItem {
      for (;;) {
      const s = steps(r);
      const { a, b, k } = s;
      const right = asExpression(s);
      const join = (x: number, y: number) => (s.first === '+' ? x + y : x - y);
      const other = (x: number, y: number) => (s.first === '+' ? x - y : x + y);
      // No parentheses; the words' order written left to right; the operations mixed up.
      const [wrong, values] =
        s.second === '×'
          ? [
              [`${k} × ${a} ${s.first} ${b}`, `${a} ${s.first} ${b} × ${k}`, `${k} ${s.first} (${a} × ${b})`],
              [join(k * a, b), join(a, b * k), join(k, a * b)],
            ]
          : [
              [`${a} ${s.first} ${b} ÷ ${k}`, `${k} ÷ (${a} ${s.first} ${b})`, `(${a} ${s.first === '+' ? '−' : '+'} ${b}) ÷ ${k}`],
              [join(a, b / k), k / join(a, b), other(a, b) / k],
            ];
      // Every choice has a different value, so working each one out tells them apart.
      const value = s.second === '×' ? k * join(a, b) : join(a, b) / k;
      if (new Set([value, ...values].map((v) => v.toFixed(9))).size !== 4) continue;
      return {
        type: 'multiple_choice',
        prompt: `Which expression means "${inWords(s).replace(/\.$/, '')}"?`,
        correct: right,
        wrong: wrong as [string, string, string],
        explanation: `The first step is ${FIRST[s.first](a, b)}, so it goes in parentheses: (${a} ${s.first} ${b}). Then ${SECOND[s.second](k)}: ${right}. Without the parentheses, the ${s.second === '×' ? 'multiplication' : 'division'} would come first.`,
        hint: 'Which step happens first? Put that step in parentheses.',
      };
      }
    },
  },
  {
    ...expressions,
    id: 'math-5-write-expressions.expression-to-words',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['expressions', 'parentheses'],
    generate(r): FamilyItem {
      for (;;) {
        const s = steps(r);
        const { a, b, k } = s;
        const flip: Steps = { ...s, first: s.first === '+' ? '−' : '+' };
        const join = (x: number, y: number) => (s.first === '+' ? x + y : x - y);
        const then = s.first === '+' ? `add ${b}` : `subtract ${b}`;
        const [described, value] =
          s.second === '×'
            ? [
                // Ignoring the parentheses; the wrong first step; the numbers in each other's steps.
                [
                  `Multiply ${k} by ${a}, then ${then}.`,
                  inWords(flip),
                  `Multiply ${a} by ${b}, then ${s.first === '+' ? 'add' : 'subtract'} ${k}.`,
                ],
                [
                  join(k * a, b),
                  k * (s.first === '+' ? a - b : a + b),
                  s.first === '+' ? a * b + k : a * b - k,
                ],
              ]
            : [
                [
                  `${FIRST[s.first](a, b)[0]!.toUpperCase()}${FIRST[s.first](a, b).slice(1)}, then multiply by ${k}.`,
                  inWords(flip),
                  `Divide ${a} by ${k}, then ${then}.`,
                ],
                [join(a, b) * k, (s.first === '+' ? a - b : a + b) / k, join(a / k, b)],
              ];
        const right = s.second === '×' ? k * join(a, b) : join(a, b) / k;
        if (new Set([right, ...value]).size !== 4 || value.some((v) => v <= 0)) continue;
        const wrong = described;
        return {
          type: 'multiple_choice',
          prompt: `Which words describe ${asExpression(s)}?`,
          correct: inWords(s),
          wrong: wrong as [string, string, string],
          explanation: `The parentheses come first: ${FIRST[s.first](a, b)}. Then ${SECOND[s.second](k)}. So ${asExpression(s)} means: ${inWords(s)}`,
          hint: 'What is inside the parentheses? That step comes first.',
        };
      }
    },
  },
  {
    ...expressions,
    id: 'math-5-write-expressions.compare-without-computing',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['expressions', 'reasoning'],
    generate(r): FamilyItem {
      const [a, b] = [r.int(1200, 49000), r.int(105, 990)];
      const k = r.int(2, 9);
      const sum = `${c(a)} + ${b}`;
      if (r.int(0, 1) === 0) {
        return {
          type: 'multiple_choice',
          prompt: `Without calculating, how does ${k} × (${sum}) compare with ${sum}?`,
          correct: `It is ${k} times as large.`,
          wrong: [`It is ${k} more.`, `It is ${b} times as large.`, 'It is the same.'] as [
            string,
            string,
            string,
          ],
          explanation: `${k} × (${sum}) means ${k} groups of ${sum}. So it is ${k} times as large as ${sum}, whatever the sum is.`,
          hint: `What does multiplying the whole sum by ${k} do to it?`,
        };
      }
      return {
        type: 'multiple_choice',
        prompt: `Without calculating, how does (${sum}) ÷ ${k} compare with ${sum}?`,
        correct: `It is 1/${k} as large.`,
        wrong: [`It is ${k} times as large.`, `It is ${k} less.`, 'It is the same.'] as [
          string,
          string,
          string,
        ],
        explanation: `(${sum}) ÷ ${k} splits ${sum} into ${k} equal parts and keeps one. So it is 1/${k} as large as ${sum}.`,
        hint: `What does dividing the whole sum by ${k} do to it?`,
      };
    },
  },
  {
    ...units,
    id: 'math-5-convert-units.convert',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['measurement', 'conversion'],
    generate(r): FamilyItem {
      const conv = r.pick(CONVERSIONS);
      const n = conv.per >= 100 ? r.int(2, 9) : r.int(2, 12);
      return {
        type: 'fill_blank',
        prompt: `${plural(n, conv.big)} = ? ${conv.small[1]}`,
        answer: n * conv.per,
        explanation: `1 ${conv.big[0]} = ${c(conv.per)} ${conv.small[1]}, so ${plural(n, conv.big)} = ${n} × ${c(conv.per)} = ${c(n * conv.per)} ${conv.small[1]}.`,
        hint: `How many ${conv.small[1]} are in 1 ${conv.big[0]}?`,
      };
    },
  },
  {
    ...units,
    id: 'math-5-convert-units.metric-decimals',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['measurement', 'conversion', 'decimals'],
    generate(r): FamilyItem {
      // Small to big with a decimal answer: 5 cm = 0.05 m, the standard's own example.
      const conv = r.pick(METRIC);
      const places = conv.per === 100 ? 2 : 3;
      let m = r.int(1, conv.per * 5 - 1);
      while (m % 10 === 0) m = r.int(1, conv.per * 5 - 1);
      const right = decimal(m, places);
      // The point one place off either way, or the number not converted at all.
      const wrong = [decimal(m, places - 1), decimal(m, places + 1), c(m)];
      return {
        type: 'multiple_choice',
        prompt: `${plural(m, conv.small)} = how many ${conv.big[1]}?`,
        correct: `${right} ${conv.big[1]}`,
        wrong: wrong.map((w) => `${w} ${conv.big[1]}`) as [string, string, string],
        explanation: `1 ${conv.small[0]} is 1/${conv.per} of a ${conv.big[0]}, so divide by ${c(conv.per)}: ${c(m)} ÷ ${c(conv.per)} = ${right}. Dividing by ${c(conv.per)} moves each digit ${places} places to the right.`,
        hint: `Is a ${conv.big[0]} bigger or smaller than a ${conv.small[0]}? Then should the number get bigger or smaller?`,
      };
    },
  },
  {
    ...units,
    id: 'math-5-convert-units.multi-step',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['measurement', 'conversion', 'word-problem'],
    generate(r): FamilyItem {
      const story = r.pick(STORIES);
      const conv = CONVERSIONS[story.conversion]!;
      const whole = r.int(2, conv.per >= 100 ? 5 : 9);
      const total = whole * conv.per;
      let part = r.int(1, total - 1);
      while (part % conv.per === 0) part = r.int(1, total - 1);
      return {
        type: 'fill_blank',
        prompt: story.text(whole, part),
        answer: total - part,
        explanation: `First change ${plural(whole, conv.big)} to ${conv.small[1]}: ${whole} × ${c(conv.per)} = ${c(total)} ${conv.small[1]}. Then subtract: ${c(total)} − ${c(part)} = ${c(total - part)} ${conv.small[1]}.`,
        hint: `Change both amounts to ${conv.small[1]} first.`,
      };
    },
  },
];
