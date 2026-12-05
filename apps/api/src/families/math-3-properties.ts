/**
 * math-3-properties-multiplication: CCSS 3.OA.B.5, built to the item spec in
 * content/specs/math/3/OA.md. The properties are used as strategies and never
 * named, as the standard's footnote allows. Wrong options and wrong claims
 * come from the misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const B5 = 'CCSS.MATH.CONTENT.3.OA.B.5';

const common = {
  version: 1,
  skillId: 'math-3-properties-multiplication',
  subject: 'math',
  gradeLevel: '3',
} as const;

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const SOLVE = 'What number makes the equation true?';

// a × b with one factor broken into a known fact and the rest, as in the
// standard's 8 × 7 = (8 × 5) + (8 × 2): 5 and the rest from 6 up, otherwise 2
// and the rest. a starts at 3: for 2 × 4, the wrong option (2 + 2) + (2 + 2)
// would also make 8.
function brokenProduct(r: Rng) {
  const a = r.int(3, 9);
  const b = r.int(4, 9);
  const p = b >= 6 ? 5 : 2;
  const q = b - p;
  const first = r.int(0, 1) === 0;
  const times = (part: number | string) => (first ? `${part} × ${a}` : `${a} × ${part}`);
  const plus = (part: number) => (first ? `${part} + ${a}` : `${a} + ${part}`);
  const right = `(${times(p)}) + (${times(q)})`;
  return {
    a,
    b,
    p,
    q,
    times,
    value: a * b,
    target: times(b),
    right,
    incomplete: `(${times(p)}) + ${q}`,
    multiplied: `(${times(p)}) × (${times(q)})`,
    added: `(${plus(p)}) + (${plus(q)})`,
    swapped: first ? `${a} × ${b}` : `${b} × ${a}`,
    work: `${b} is ${p} + ${q}, so ${times(b)} = ${right} = ${a * p} + ${a * q} = ${a * b}.`,
  };
}

// total ÷ d with a quotient from 11 to 19, broken into ten d's and the rest:
// 48 ÷ 4 = (40 ÷ 4) + (8 ÷ 4). The total stays within 99.
function brokenQuotient(r: Rng) {
  const d = r.int(2, 9);
  const ones = r.int(1, Math.min(9, Math.floor(99 / d) - 10));
  const quotient = 10 + ones;
  const total = d * quotient;
  const tens = 10 * d;
  const rest = ones * d;
  const split = (m: number) => `(${m * d} ÷ ${d}) + (${(quotient - m) * d} ÷ ${d})`;
  return {
    d,
    quotient,
    total,
    tens,
    rest,
    split,
    target: `${total} ÷ ${d}`,
    right: split(10),
    incomplete: `(${tens} ÷ ${d}) + ${rest}`,
    multiplied: `(${tens} ÷ ${d}) × (${rest} ÷ ${d})`,
    swapped: `${d} ÷ ${total}`,
    work: `${total} is ${tens} + ${rest}, so ${total} ÷ ${d} = ${split(10)} = 10 + ${ones} = ${quotient}.`,
  };
}

// Three different factors from 2 to 9 with a product within 100. Different,
// because with two 2s a wrong option would also be right: (2 + 2) × 3 = 2 × 2 × 3.
function threeFactors(r: Rng) {
  for (;;) {
    const a = r.int(2, 9);
    const b = r.int(2, 9);
    const c = r.int(2, 9);
    if (a === b || b === c || a === c || a * b * c > 100) continue;
    const value = a * b * c;
    return {
      a,
      b,
      c,
      value,
      target: `${a} × ${b} × ${c}`,
      regrouped: [
        { text: `${a} × ${b * c}`, why: `${b} × ${c} = ${b * c}, and ${a} × ${b * c} = ${value}.` },
        { text: `${a * b} × ${c}`, why: `${a} × ${b} = ${a * b}, and ${a * b} × ${c} = ${value}.` },
        { text: `${a * c} × ${b}`, why: `${a} × ${c} = ${a * c}, and ${a * c} × ${b} = ${value}.` },
      ],
      wrong: [
        { text: `${a} × ${b + c}`, why: `it adds ${b} and ${c} instead of multiplying them, and ${a} × ${b + c} = ${a * (b + c)}.` },
        { text: `${a + b} × ${c}`, why: `it adds ${a} and ${b} instead of multiplying them, and ${a + b} × ${c} = ${(a + b) * c}.` },
        { text: `${a * b} + ${c}`, why: `it adds ${c} instead of multiplying by it, and ${a * b} + ${c} = ${a * b + c}.` },
      ],
    };
  }
}

type Claim = { text: string; why: string };

/** A target to find, with true and false claims about what it is the same as. */
function claimsAbout(r: Rng): { target: string; value: number; right: Claim[]; wrong: Claim[] } {
  const kind = r.int(0, 2);
  if (kind === 0) {
    let s = brokenProduct(r);
    // a ≠ b, so the other order is a different expression.
    while (s.a === s.b) s = brokenProduct(r);
    return {
      target: s.target,
      value: s.value,
      right: [
        { text: s.right, why: `${s.b} is ${s.p} + ${s.q}, and ${s.right} = ${s.a * s.p} + ${s.a * s.q} = ${s.value}.` },
        { text: s.swapped, why: 'multiplying in a different order gives the same product.' },
      ],
      wrong: [
        { text: s.incomplete, why: `${s.incomplete} = ${s.a * s.p + s.q}. The ${s.q} has to be multiplied by ${s.a} too.` },
        { text: s.multiplied, why: 'the two parts have to be added, not multiplied.' },
        { text: s.added, why: `${s.added} = ${2 * s.a + s.b}. It adds where it should multiply.` },
      ],
    };
  }
  if (kind === 1) {
    const t = threeFactors(r);
    return { target: t.target, value: t.value, right: t.regrouped, wrong: t.wrong };
  }
  const s = brokenQuotient(r);
  // A second true split, other than ten d's and the rest (either way round).
  let m = r.int(2, s.quotient - 2);
  while (m === 10 || m === s.quotient - 10) m = r.int(2, s.quotient - 2);
  const n = s.quotient - m;
  return {
    target: s.target,
    value: s.quotient,
    right: [
      { text: s.right, why: `${s.total} is ${s.tens} + ${s.rest}, and ${s.right} = 10 + ${s.quotient - 10} = ${s.quotient}.` },
      { text: s.split(m), why: `${s.total} is ${m * s.d} + ${n * s.d}, and ${s.split(m)} = ${m} + ${n} = ${s.quotient}.` },
    ],
    wrong: [
      { text: s.incomplete, why: `${s.incomplete} = ${10 + s.rest}. The ${s.rest} has to be divided by ${s.d} too.` },
      { text: s.multiplied, why: 'the two parts have to be added, not multiplied.' },
      { text: s.swapped, why: `dividing in the other order changes the answer, and ${s.swapped} is less than 1.` },
    ],
  };
}

export const propertyFamilies: ItemFamily[] = [
  {
    ...common,
    standards: [B5],
    id: 'math-3-properties-multiplication.missing-number',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['properties', 'equations'],
    generate(r): FamilyItem {
      const form = r.int(0, 3);
      if (form === 0) {
        const a = r.int(2, 9);
        let b = r.int(2, 9);
        while (b === a) b = r.int(2, 9);
        return {
          type: 'fill_blank',
          prompt: `${a} × ${b} = ${b} × ?. ${SOLVE}`,
          answer: a,
          explanation: `${a} × ${b} and ${b} × ${a} multiply the same two numbers in a different order, so both are ${a * b}. The missing number is ${a}.`,
          hint: 'Does multiplying in a different order change the product?',
        };
      }
      if (form === 1) {
        const t = threeFactors(r);
        if (r.int(0, 1) === 0) {
          return {
            type: 'fill_blank',
            prompt: `${t.target} = ${t.a} × ?. ${SOLVE}`,
            answer: t.b * t.c,
            explanation: `Multiply ${t.b} × ${t.c} first: ${t.b} × ${t.c} = ${t.b * t.c}. So ${t.target} = ${t.a} × ${t.b * t.c}, and the missing number is ${t.b * t.c}.`,
            hint: `Multiply ${t.b} × ${t.c} first.`,
          };
        }
        return {
          type: 'fill_blank',
          prompt: `${t.target} = ? × ${t.c}. ${SOLVE}`,
          answer: t.a * t.b,
          explanation: `Multiply ${t.a} × ${t.b} first: ${t.a} × ${t.b} = ${t.a * t.b}. So ${t.target} = ${t.a * t.b} × ${t.c}, and the missing number is ${t.a * t.b}.`,
          hint: `Multiply ${t.a} × ${t.b} first.`,
        };
      }
      if (form === 2) {
        const s = brokenProduct(r);
        return {
          type: 'fill_blank',
          prompt: `${s.target} = (${s.times(s.p)}) + (${s.times('?')}). ${SOLVE}`,
          answer: s.q,
          explanation: `${s.work} The missing number is ${s.q}.`,
          hint: `${s.b} is ${s.p} plus what number?`,
        };
      }
      const s = brokenQuotient(r);
      return {
        type: 'fill_blank',
        prompt: `${s.target} = (${s.tens} ÷ ${s.d}) + (? ÷ ${s.d}). ${SOLVE}`,
        answer: s.rest,
        explanation: `${s.work} The missing number is ${s.rest}.`,
        hint: `${s.total} is ${s.tens} plus what number?`,
      };
    },
  },
  {
    ...common,
    standards: [B5],
    id: 'math-3-properties-multiplication.same-product',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['properties'],
    generate(r): FamilyItem {
      const t = threeFactors(r);
      const right = r.pick(t.regrouped);
      return {
        type: 'multiple_choice',
        prompt: `Which has the same product as ${t.target}?`,
        correct: right.text,
        wrong: [t.wrong[0]!.text, t.wrong[1]!.text, t.wrong[2]!.text],
        explanation: `You can multiply the numbers in any order and group them any way. ${right.why} Adding two of the numbers instead changes the product.`,
        hint: 'Multiply two of the numbers first, then multiply by the third.',
      };
    },
  },
  {
    ...common,
    standards: [B5],
    id: 'math-3-properties-multiplication.break-apart',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['properties', 'break-apart'],
    generate(r): FamilyItem {
      if (r.int(0, 2) < 2) {
        const s = brokenProduct(r);
        return {
          type: 'multiple_choice',
          prompt: `Which is equal to ${s.target}?`,
          correct: s.right,
          wrong: [s.incomplete, s.multiplied, s.added],
          explanation: `${s.work} Both parts are multiplied by ${s.a}, and then they are added.`,
          hint: `Break ${s.b} into ${s.p} and ${s.q}.`,
        };
      }
      const s = brokenQuotient(r);
      return {
        type: 'multiple_choice',
        prompt: `Which is equal to ${s.target}?`,
        correct: s.right,
        wrong: [s.incomplete, s.multiplied, s.swapped],
        explanation: `${s.work} Both parts are divided by ${s.d}, and then they are added. ${s.swapped} is not the same: dividing in the other order changes the answer.`,
        hint: `Break ${s.total} into ${s.tens} and the rest, then divide each part by ${s.d}.`,
      };
    },
  },
  {
    ...common,
    standards: [B5],
    id: 'math-3-properties-multiplication.who-is-right',
    dok: 3,
    difficultyTier: 'hard',
    tags: ['properties', 'reasoning'],
    generate(r): FamilyItem {
      const { target, value, right, wrong } = claimsAbout(r);
      const t = r.shuffle(right);
      const f = r.shuffle(wrong);
      const verdict = r.int(0, 3);
      const pairs: [Claim, Claim][] = [
        [t[0]!, f[0]!],
        [f[0]!, t[0]!],
        [t[0]!, t[1]!],
        [f[0]!, f[1]!],
      ];
      const [c1, c2] = pairs[verdict]!;
      const [n1, n2] = r.shuffle(NAMES);
      const options = [`${n1} is right, and ${n2} is not.`, `${n2} is right, and ${n1} is not.`, 'They are both right.', 'They are both wrong.'];
      const isRight = (c: Claim) => right.includes(c);
      return {
        type: 'multiple_choice',
        prompt: `${n1} and ${n2} want to find ${target}. ${n1} says it is the same as ${c1.text}. ${n2} says it is the same as ${c2.text}. Who is right?`,
        correct: options[verdict]!,
        wrong: options.filter((_, i) => i !== verdict) as [string, string, string],
        explanation: `${target} = ${value}. ${n1} is ${isRight(c1) ? 'right' : 'wrong'}: ${c1.why} ${n2} is ${isRight(c2) ? 'right' : 'wrong'}: ${c2.why}`,
        hint: `Work out what each of them wrote. Is it the same as ${target}?`,
      };
    },
  },
];
