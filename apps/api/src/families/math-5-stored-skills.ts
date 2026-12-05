/**
 * Runtime families for three grade 5 skills whose stored questions didn't
 * fit their standards, built to the item specs in content/specs/math/5/:
 * - math-5-fractions-divide: CCSS 5.NF.B.7, a unit fraction divided by a
 *   whole number and a whole number divided by a unit fraction. The stored
 *   fraction-by-fraction questions (grade 6, 6.NS.A.1) were removed.
 * - math-5-patterns: CCSS 5.OA.B.3, two patterns from two rules. The stored
 *   "next number" questions (grade 4, 4.OA.C.5) were removed.
 * - math-5-order-operations: CCSS 5.OA.A.1, parentheses, brackets and braces.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import { type Frac, distinct, show } from './math-5-fractions.js';

const NF7 = 'CCSS.MATH.CONTENT.5.NF.B.7';
const OA3 = 'CCSS.MATH.CONTENT.5.OA.B.3';
const OA1 = 'CCSS.MATH.CONTENT.5.OA.A.1';

const divide = {
  version: 1,
  skillId: 'math-5-fractions-divide',
  subject: 'math' as const,
  gradeLevel: '5',
  standards: [NF7],
};
const patterns = {
  version: 1,
  skillId: 'math-5-patterns',
  subject: 'math' as const,
  gradeLevel: '5',
  standards: [OA3],
};
const grouping = {
  version: 1,
  skillId: 'math-5-order-operations',
  subject: 'math' as const,
  gradeLevel: '5',
  standards: [OA1],
};

const ORDINAL = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
const UNIT_NAME: Record<number, string> = {
  2: 'half',
  3: 'third',
  4: 'fourth',
  5: 'fifth',
  6: 'sixth',
  8: 'eighth',
  10: 'tenth',
  12: 'twelfth',
};

/** An amount with its unit: "1/6 pound", "1 1/2 pounds", "12 servings". */
const amount = (f: Frac, one: string, many: string) => `${show(f)} ${f[0] <= f[1] ? one : many}`;

const SHARES: { one: string; many: string; text: (d: number, n: number) => string }[] = [
  {
    one: 'pound',
    many: 'pounds',
    text: (d, n) =>
      `${n} friends share 1/${d} pound of chocolate equally. How much chocolate does each friend get?`,
  },
  {
    one: 'liter',
    many: 'liters',
    text: (d, n) =>
      `${n} plants share 1/${d} liter of water equally. How much water does each plant get?`,
  },
  {
    one: 'meter',
    many: 'meters',
    text: (d, n) =>
      `A piece of string 1/${d} meter long is cut into ${n} equal pieces. How long is each piece?`,
  },
];
const SERVINGS: { text: (d: number, n: number) => string; unit: [string, string] }[] = [
  {
    unit: ['serving', 'servings'],
    text: (d, n) => `How many 1/${d}-cup servings are in ${n} cups of raisins?`,
  },
  {
    unit: ['piece', 'pieces'],
    text: (d, n) =>
      `A ${n}-foot board is cut into pieces that are each 1/${d} foot long. How many pieces are there?`,
  },
  {
    unit: ['bag', 'bags'],
    text: (d, n) =>
      `A store has ${n} pounds of nuts. It fills bags that hold 1/${d} pound each. How many bags can it fill?`,
  },
];

/** The value of an expression with ( ), [ ] and { }, × ÷ before + −. */
function value(expr: string): number {
  const tokens = expr.match(/\d+|[×÷+−()[\]{}]/g) ?? [];
  let i = 0;
  const atom = (): number => {
    const t = tokens[i++]!;
    if (!'([{'.includes(t)) return Number(t);
    const v = sum();
    i++;
    return v;
  };
  const term = (): number => {
    let v = atom();
    while (tokens[i] === '×' || tokens[i] === '÷')
      v = tokens[i++] === '×' ? v * atom() : v / atom();
    return v;
  };
  const sum = (): number => {
    let v = term();
    while (tokens[i] === '+' || tokens[i] === '−')
      v = tokens[i++] === '+' ? v + term() : v - term();
    return v;
  };
  return sum();
}

export const storedSkillFamilies: ItemFamily[] = [
  {
    ...divide,
    id: 'math-5-fractions-divide.unit-by-whole',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['fractions', 'division', 'unit-fractions'],
    generate(r): FamilyItem {
      for (;;) {
        const d = r.pick([2, 3, 4, 5, 6, 8, 10]);
        const n = r.int(2, 9);
        const right: Frac = [1, d * n];
        const wrong: Frac[] = [
          [n, d],
          [d, n],
          [1, d + n],
        ];
        if (!distinct([right, ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: `1/${d} ÷ ${n} = ?`,
          correct: show(right),
          wrong: wrong.map(show) as [string, string, string],
          explanation: `Split 1/${d} into ${n} equal parts. Each part is 1/${d * n} of the whole, because ${n} × 1/${d * n} = ${n}/${d * n} = 1/${d}. So 1/${d} ÷ ${n} = 1/${d * n}.`,
          hint: `Picture 1/${d} of a strip cut into ${n} equal parts. What part of the whole strip is each one?`,
        };
      }
    },
  },
  {
    ...divide,
    id: 'math-5-fractions-divide.whole-by-unit',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['fractions', 'division', 'unit-fractions'],
    generate(r): FamilyItem {
      const d = r.pick([2, 3, 4, 5, 6, 8, 10]);
      const n = r.int(2, 9);
      return {
        type: 'fill_blank',
        prompt: `${n} ÷ 1/${d} = ?`,
        answer: n * d,
        explanation: `${n} ÷ 1/${d} asks how many ${UNIT_NAME[d]}s are in ${n}. Each whole has ${d} ${UNIT_NAME[d]}s, so ${n} wholes have ${n} × ${d} = ${n * d}. Check: ${n * d} × 1/${d} = ${n}.`,
        hint: `How many ${UNIT_NAME[d]}s are in 1 whole?`,
      };
    },
  },
  {
    ...divide,
    id: 'math-5-fractions-divide.story',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'division', 'unit-fractions', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const d = r.pick([2, 3, 4, 5, 6, 8]);
        const n = r.int(2, 8);
        if (r.int(0, 1) === 0) {
          const s = r.pick(SHARES);
          const right: Frac = [1, d * n];
          const wrong: Frac[] = [
            [n, d],
            [d, n],
            [1, d + n],
          ];
          if (!distinct([right, ...wrong])) continue;
          return {
            type: 'multiple_choice',
            prompt: s.text(d, n),
            correct: amount(right, s.one, s.many),
            wrong: wrong.map((f) => amount(f, s.one, s.many)) as [string, string, string],
            explanation: `Divide: 1/${d} ÷ ${n} = 1/${d * n}, because ${n} equal parts of 1/${d} are each 1/${d * n} of the whole. Each gets ${amount(right, s.one, s.many)}.`,
            hint: `Is 1/${d} being shared into ${n} parts, or are you counting how many 1/${d}s fit?`,
          };
        }
        const s = r.pick(SERVINGS);
        const right = n * d;
        const wrong: Frac[] = [
          [n, d],
          [n + d, 1],
          [1, n * d],
        ];
        if (!distinct([[right, 1], ...wrong])) continue;
        const unit = (f: Frac) => `${show(f)} ${f[0] <= f[1] ? s.unit[0] : s.unit[1]}`;
        return {
          type: 'multiple_choice',
          prompt: s.text(d, n),
          correct: `${right} ${s.unit[1]}`,
          wrong: wrong.map(unit) as [string, string, string],
          explanation: `Count how many 1/${d}s are in ${n}: ${n} ÷ 1/${d} = ${n} × ${d} = ${right}, because each whole holds ${d} of them.`,
          hint: `How many 1/${d}s fit in 1 whole? Then in ${n}?`,
        };
      }
    },
  },
  {
    ...patterns,
    id: 'math-5-patterns.compare-terms',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['patterns', 'two-rules', 'relationships'],
    generate(r): FamilyItem {
      for (;;) {
        const p = r.int(2, 12);
        const k = r.int(2, 6);
        const q = p * k;
        // "2 more" and "2 times" would be the same choice when p = k = 2.
        if (q - p === k) continue;
        const rules = `Pattern A starts at 0 and adds ${p} each time. Pattern B starts at 0 and adds ${q} each time.`;
        if (r.int(0, 1) === 0) {
          return {
            type: 'multiple_choice',
            prompt: `${rules} How does each term of Pattern B compare with the matching term of Pattern A?`,
            correct: `It is ${k} times as large.`,
            wrong: [`It is ${q - p} more.`, `It is ${k} more.`, `It is 1/${k} as large.`] as [string, string, string],
            explanation: `The terms go 0, ${p}, ${2 * p}, … and 0, ${q}, ${2 * q}, …. Pattern B adds ${q} each time, which is ${k} times the ${p} that Pattern A adds. So each term of B is ${k} times the matching term of A: ${p} × ${k} = ${q}, ${2 * p} × ${k} = ${2 * q}, and so on.`,
            hint: `Write the first few terms of each. Compare the 2nd terms, then the 3rd terms.`,
          };
        }
        return {
          type: 'multiple_choice',
          prompt: `${rules} How does each term of Pattern A compare with the matching term of Pattern B?`,
          correct: `It is 1/${k} as large.`,
          wrong: [`It is ${q - p} less.`, `It is ${k} times as large.`, `It is ${k} less.`] as [string, string, string],
          explanation: `The terms go 0, ${p}, ${2 * p}, … and 0, ${q}, ${2 * q}, …. Pattern A adds ${p} each time, which is 1/${k} of the ${q} that Pattern B adds. So each term of A is 1/${k} as large as the matching term of B: ${q} ÷ ${k} = ${p}, ${2 * q} ÷ ${k} = ${2 * p}, and so on.`,
          hint: `Write the first few terms of each. Compare the 2nd terms, then the 3rd terms.`,
        };
      }
    },
  },
  {
    ...patterns,
    id: 'math-5-patterns.ordered-pair',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['patterns', 'two-rules', 'ordered-pairs'],
    generate(r): FamilyItem {
      for (;;) {
        const [p, q] = [r.int(2, 9), r.int(2, 12)];
        if (p === q) continue;
        const n = r.int(4, 7);
        const term = (step: number, at: number) => (at - 1) * step;
        const pair = (x: number, y: number) => `(${x}, ${y})`;
        const right = pair(term(p, n), term(q, n));
        const wrong = [
          pair(term(q, n), term(p, n)),
          pair(term(p, n + 1), term(q, n + 1)),
          pair(term(p, n), term(q, n - 1)),
        ];
        if (new Set([right, ...wrong]).size !== 4) continue;
        return {
          type: 'multiple_choice',
          prompt: `Pattern A starts at 0 and adds ${p}. Pattern B starts at 0 and adds ${q}. Which ordered pair shows the ${ORDINAL[n]} term of Pattern A and the ${ORDINAL[n]} term of Pattern B?`,
          correct: right,
          wrong: wrong as [string, string, string],
          explanation: `The 1st terms are 0, so the ${ORDINAL[n]} terms come after ${n - 1} steps: Pattern A has ${n - 1} × ${p} = ${term(p, n)}, and Pattern B has ${n - 1} × ${q} = ${term(q, n)}. Pattern A's term comes first: ${right}.`,
          hint: 'Write out both patterns, term by term, side by side.',
        };
      }
    },
  },
  {
    ...patterns,
    id: 'math-5-patterns.matching-term',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['patterns', 'two-rules', 'relationships'],
    generate(r): FamilyItem {
      const p = r.int(2, 9);
      const k = r.int(2, 5);
      const q = p * k;
      const at = r.int(5, 10);
      const a = p * at;
      return {
        type: 'fill_blank',
        prompt: `Pattern A starts at 0 and adds ${p}. Pattern B starts at 0 and adds ${q}. When a term of Pattern A is ${a}, what is the matching term of Pattern B?`,
        answer: a * k,
        explanation: `Each term of Pattern B is ${k} times the matching term of Pattern A, because ${q} is ${k} times ${p}. So the term matching ${a} is ${a} × ${k} = ${a * k}.`,
        hint: `How many times as large as ${p} is ${q}?`,
      };
    },
  },
  {
    ...grouping,
    id: 'math-5-order-operations.brackets',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['order-of-operations', 'parentheses', 'brackets', 'braces'],
    generate(r): FamilyItem {
      for (;;) {
        const [a, b, c, d] = [r.int(2, 9), r.int(2, 30), r.int(2, 9), r.int(2, 9)];
        const kind = r.int(0, 3);
        const expr = [
          `${a} × [${b} − (${c} + ${d})]`,
          `[${b} + (${c} × ${d})] ÷ ${a}`,
          `${b} + [${a} × (${c} + ${d})]`,
          `{${b} + [${a} × (${c} − ${d})]} ÷ ${a}`,
        ][kind]!;
        const v = value(expr);
        if (!Number.isInteger(v) || v <= 0 || v > 400) continue;
        if (kind === 0 && b <= c + d) continue;
        if (kind === 3 && c <= d) continue;
        const inner = value(expr.slice(expr.lastIndexOf('('), expr.indexOf(')') + 1));
        return {
          type: 'fill_blank',
          prompt: `${expr} = ?`,
          answer: v,
          explanation: `Work from the inside out: first the parentheses, ${expr.slice(expr.lastIndexOf('('), expr.indexOf(')') + 1)} = ${inner}, then the brackets${kind === 3 ? ', then the braces' : ''}, then what is left. ${expr} = ${v}.`,
          hint: 'Start with the innermost grouping, the parentheses.',
        };
      }
    },
  },
  {
    ...grouping,
    id: 'math-5-order-operations.which-value',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['order-of-operations', 'parentheses'],
    generate(r): FamilyItem {
      for (;;) {
        const [a, b, c] = [r.int(2, 12), r.int(2, 12), r.int(2, 9)];
        const [o1, o2] = r.pick([
          ['+', '×'],
          ['×', '+'],
          ['−', '×'],
          ['×', '−'],
        ] as const);
        const options = [
          `(${a} ${o1} ${b}) ${o2} ${c}`,
          `${a} ${o1} (${b} ${o2} ${c})`,
          `(${a} ${o2} ${b}) ${o1} ${c}`,
          `${a} ${o2} (${b} ${o1} ${c})`,
        ];
        const values = options.map(value);
        if (new Set(values).size !== 4 || values.some((v) => v <= 0)) continue;
        const pick = r.int(0, 3);
        const target = values[pick]!;
        return {
          type: 'multiple_choice',
          prompt: `Which expression has a value of ${target}?`,
          correct: options[pick]!,
          wrong: options.filter((_, i) => i !== pick) as [string, string, string],
          explanation: `Do the parentheses first. ${options[pick]} = ${target}. The others: ${options
            .flatMap((o, i) => (i === pick ? [] : [`${o} = ${values[i]}`]))
            .join(', ')}.`,
          hint: 'Work out the part in parentheses first in each one.',
        };
      }
    },
  },
];
