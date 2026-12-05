/**
 * math-3-unknown-factor: CCSS 3.OA.A.4 and 3.OA.B.6, built to the item spec
 * in content/specs/math/3/OA.md. Every wrong option comes from a
 * misconception the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const A4 = 'CCSS.MATH.CONTENT.3.OA.A.4';
const B6 = 'CCSS.MATH.CONTENT.3.OA.B.6';

const common = { version: 1, skillId: 'math-3-unknown-factor', subject: 'math', gradeLevel: '3' } as const;

// Factors 2–9 (our choice): 1 gives the unknown away, 0 can't be a divisor,
// and every product stays within 100.
const fact = (r: Rng) => {
  const a = r.int(2, 9);
  const b = r.int(2, 9);
  return { a, b, c: a * b };
};

// 2 × 2 = 4 is the one fact where subtracting gives the right number
// (4 − 2 = 2), which would make a "subtracts" wrong option true.
const factNot2x2 = (r: Rng) => {
  for (;;) {
    const f = fact(r);
    if (f.a !== 2 || f.b !== 2) return f;
  }
};

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const CONTEXTS = [
  { things: 'apples', verb: 'puts', into: 'into', in: 'in', one: 'bag', many: 'bags' },
  { things: 'stickers', verb: 'puts', into: 'on', in: 'on', one: 'page', many: 'pages' },
  { things: 'pencils', verb: 'packs', into: 'into', in: 'in', one: 'box', many: 'boxes' },
  { things: 'cookies', verb: 'puts', into: 'on', in: 'on', one: 'plate', many: 'plates' },
  { things: 'marbles', verb: 'puts', into: 'into', in: 'in', one: 'jar', many: 'jars' },
  { things: 'cards', verb: 'sorts', into: 'into', in: 'in', one: 'pile', many: 'piles' },
  { things: 'shells', verb: 'puts', into: 'into', in: 'in', one: 'bucket', many: 'buckets' },
  { things: 'crayons', verb: 'puts', into: 'into', in: 'in', one: 'cup', many: 'cups' },
] as const;

const SOLVE = 'What number makes the equation true?';

export const unknownFactorFamilies: ItemFamily[] = [
  {
    ...common,
    id: 'math-3-unknown-factor.product',
    standards: [A4],
    dok: 1,
    difficultyTier: 'easy',
    tags: ['unknown-number', 'equations'],
    generate(r): FamilyItem {
      const { a, b, c } = fact(r);
      return r.int(0, 1) === 0
        ? {
            type: 'fill_blank',
            prompt: `${a} × ${b} = ?`,
            answer: c,
            explanation: `${a} groups of ${b} make ${c}, so ${a} × ${b} = ${c}.`,
            hint: `Count by ${b}s, ${a} times.`,
          }
        : {
            type: 'fill_blank',
            prompt: `${c} ÷ ${a} = ?`,
            answer: b,
            explanation: `${c} ÷ ${a} asks "${a} times what makes ${c}?" ${a} × ${b} = ${c}, so ${c} ÷ ${a} = ${b}.`,
            hint: `Think: ${a} times what number makes ${c}?`,
          };
    },
  },
  {
    ...common,
    id: 'math-3-unknown-factor.missing-factor',
    standards: [A4],
    dok: 1,
    difficultyTier: 'medium',
    tags: ['unknown-number', 'equations'],
    generate(r): FamilyItem {
      const { a, b, c } = fact(r);
      return r.int(0, 1) === 0
        ? {
            type: 'fill_blank',
            prompt: `${a} × ? = ${c}. ${SOLVE}`,
            answer: b,
            explanation: `Ask: ${a} times what number makes ${c}? ${a} × ${b} = ${c}, so the missing number is ${b}.`,
            hint: `Count by ${a}s until you reach ${c}.`,
          }
        : {
            type: 'fill_blank',
            prompt: `? × ${b} = ${c}. ${SOLVE}`,
            answer: a,
            explanation: `Ask: what number times ${b} makes ${c}? ${a} × ${b} = ${c}, so the missing number is ${a}.`,
            hint: `Count by ${b}s until you reach ${c}.`,
          };
    },
  },
  {
    ...common,
    id: 'math-3-unknown-factor.missing-in-division',
    standards: [A4, B6],
    dok: 1,
    difficultyTier: 'hard',
    tags: ['unknown-number', 'equations', 'division'],
    generate(r): FamilyItem {
      const { a, b: q, c } = fact(r);
      const form = r.int(0, 2);
      if (form === 2) {
        return {
          type: 'fill_blank',
          prompt: `${c} ÷ ? = ${q}. ${SOLVE}`,
          answer: a,
          explanation: `${c} ÷ ? = ${q} means ? × ${q} = ${c}. ${a} × ${q} = ${c}, so the missing number is ${a}.`,
          hint: `Think: what number times ${q} makes ${c}?`,
        };
      }
      return {
        type: 'fill_blank',
        prompt: `${form === 0 ? `? ÷ ${a} = ${q}` : `${q} = ? ÷ ${a}`}. ${SOLVE}`,
        answer: c,
        explanation: `Division undoes multiplication, so the missing number is ${q} × ${a} = ${c}. Check: ${c} ÷ ${a} = ${q}.`,
        hint: `Turn it around: ${q} × ${a} = ?`,
      };
    },
  },
  {
    ...common,
    id: 'math-3-unknown-factor.division-fact',
    standards: [B6],
    dok: 1,
    difficultyTier: 'easy',
    tags: ['unknown-number', 'division'],
    generate(r): FamilyItem {
      const a = r.int(2, 9);
      // From 3, so the neighbouring fact (q − 1) is never × 1, and "a + a"
      // (a true way to see 2 × a) never appears as a wrong option.
      const q = r.int(3, 9);
      const c = a * q;
      return {
        type: 'multiple_choice',
        prompt: `Which multiplication fact helps you find ${c} ÷ ${a}?`,
        correct: `${a} × ${q} = ${c}`,
        wrong: [`${a} × ${q - 1} = ${a * (q - 1)}`, `${a} × ${q + 1} = ${a * (q + 1)}`, `${a} + ${c - a} = ${c}`],
        explanation: `${c} ÷ ${a} asks "${a} times what makes ${c}?" ${a} × ${q} = ${c}, so ${c} ÷ ${a} = ${q}.`,
        hint: `Think: ${a} times what number makes ${c}?`,
      };
    },
  },
  {
    ...common,
    id: 'math-3-unknown-factor.situation-equation',
    standards: [A4],
    dok: 2,
    difficultyTier: 'medium',
    tags: ['unknown-number', 'equations', 'word-problem'],
    generate(r): FamilyItem {
      const { a: groups, b: size, c } = factNot2x2(r);
      const name = r.pick(NAMES);
      const ctx = r.pick(CONTEXTS);
      const groupsUnknown = r.int(0, 1) === 0;
      const shown = groupsUnknown ? size : groups;
      const n = groupsUnknown ? groups : size;
      const prompt = groupsUnknown
        ? `${name} ${ctx.verb} ${c} ${ctx.things} ${ctx.into} ${ctx.many}, with ${size} ${ctx.in} each ${ctx.one}. Which equation finds n, the number of ${ctx.many}?`
        : `${name} ${ctx.verb} ${c} ${ctx.things} ${ctx.into} ${groups} ${ctx.many}, with the same number ${ctx.in} each ${ctx.one}. Which equation finds n, the number of ${ctx.things} ${ctx.in} each ${ctx.one}?`;
      const multiplication = groupsUnknown ? `n × ${size} = ${c}` : `${groups} × n = ${c}`;
      const explanation = groupsUnknown
        ? `${c} ${ctx.things} go into groups of ${size}, and n is the number of groups. So n × ${size} = ${c}, which is the same as ${c} ÷ ${size} = n. Here n = ${n}.`
        : `${c} ${ctx.things} are shared equally by ${groups} ${ctx.many}, and n is the number ${ctx.in} each. So ${groups} × n = ${c}, which is the same as ${c} ÷ ${groups} = n. Here n = ${n}.`;
      const hint = 'Which number is the total? Is n the number of groups, or the number in each group?';
      return r.int(0, 1) === 0
        ? {
            type: 'multiple_choice',
            prompt,
            correct: `${c} ÷ ${shown} = n`,
            wrong: [`${shown} ÷ ${c} = n`, `${c} × ${shown} = n`, `${c} − ${shown} = n`],
            explanation,
            hint,
          }
        : {
            type: 'multiple_choice',
            prompt,
            correct: multiplication,
            wrong: [groupsUnknown ? `n × ${c} = ${size}` : `${c} × n = ${groups}`, `${c} − ${shown} = n`, `${c} + ${shown} = n`],
            explanation,
            hint,
          };
    },
  },
  {
    ...common,
    id: 'math-3-unknown-factor.reasoning',
    standards: [A4, B6],
    dok: 3,
    difficultyTier: 'hard',
    tags: ['unknown-number', 'reasoning'],
    generate(r): FamilyItem {
      const { a, b: missing, c } = factNot2x2(r);
      const factorFirst = r.int(0, 1) === 0;
      const equation = factorFirst ? `${a} × ? = ${c}` : `? × ${a} = ${c}`;
      const tells = (expr: string) => `${expr} tells me the missing number.`;
      return {
        type: 'multiple_choice',
        prompt: `Which reasoning finds the missing number in ${equation}?`,
        correct: tells(`${c} ÷ ${a}`),
        wrong: [tells(`${c} − ${a}`), tells(`${c} × ${a}`), tells(`${c} + ${a}`)],
        explanation: `${equation} asks ${factorFirst ? `${a} times what number` : `what number times ${a}`} makes ${c}. Division answers that: ${c} ÷ ${a} = ${missing}, and ${a} × ${missing} = ${c}.`,
        hint: `Which operation undoes multiplying by ${a}?`,
      };
    },
  },
];
