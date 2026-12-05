/**
 * math-3-division-meaning: CCSS 3.OA.A.2, built to the item spec in
 * content/specs/math/3/OA.md. A quotient means either how many are in each
 * share ("24 apples put equally into 6 bags") or how many shares there are
 * ("24 apples put into bags of 6"); every family uses both. Every wrong
 * option comes from a misconception the spec lists: "in all" and "are left"
 * read the quotient the way multiplying and subtracting would.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const A2 = 'CCSS.MATH.CONTENT.3.OA.A.2';

const common = { version: 1, skillId: 'math-3-division-meaning', subject: 'math', gradeLevel: '3' } as const;

// Quotient and divisor from 2–9 (dividends within 81), and different: when
// they match ("36 ÷ 6 = 6"), "what does the 6 tell?" has two answers, and
// 4 − 2 = 4 ÷ 2 would make the subtraction option right.
const quotient = (r: Rng) => {
  for (;;) {
    const q = r.int(2, 9);
    const d = r.int(2, 9);
    if (q !== d) return { q, d, c: q * d };
  }
};

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const CONTAINERS = [
  { things: 'apples', in: 'in', into: 'into', one: 'bag', many: 'bags' },
  { things: 'pencils', in: 'in', into: 'into', one: 'box', many: 'boxes' },
  { things: 'marbles', in: 'in', into: 'into', one: 'jar', many: 'jars' },
  { things: 'stickers', in: 'on', into: 'onto', one: 'page', many: 'pages' },
  { things: 'cookies', in: 'on', into: 'onto', one: 'plate', many: 'plates' },
  { things: 'crayons', in: 'in', into: 'into', one: 'cup', many: 'cups' },
  { things: 'shells', in: 'in', into: 'into', one: 'bucket', many: 'buckets' },
] as const;

const capital = (t: string) => t[0]!.toUpperCase() + t.slice(1);

export const divisionMeaningFamilies: ItemFamily[] = [
  {
    ...common,
    standards: [A2],
    id: 'math-3-division-meaning.situation-expression',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['division', 'equal-groups'],
    generate(r): FamilyItem {
      const { q, d, c } = quotient(r);
      const name = r.pick(NAMES);
      const ctx = r.pick(CONTAINERS);
      const wrong: [string, string, string] = [`${d} ÷ ${c}`, `${c} − ${d}`, `${c} × ${d}`];
      if (r.int(0, 1) === 0) {
        return {
          type: 'multiple_choice',
          prompt: `${name} puts ${c} ${ctx.things} equally ${ctx.into} ${d} ${ctx.many}. Which expression tells how many ${ctx.things} go ${ctx.in} each ${ctx.one}?`,
          correct: `${c} ÷ ${d}`,
          wrong,
          explanation: `Putting ${c} ${ctx.things} equally ${ctx.into} ${d} ${ctx.many} splits ${c} into ${d} equal groups, so the expression is ${c} ÷ ${d}. Each ${ctx.one} gets ${q}.`,
          hint: `What is being shared, and ${ctx.into} how many ${ctx.many}?`,
        };
      }
      return {
        type: 'multiple_choice',
        prompt: `${name} puts ${c} ${ctx.things} ${ctx.into} ${ctx.many}, with ${d} ${ctx.in} each ${ctx.one}. Which expression tells how many ${ctx.many} ${name} fills?`,
        correct: `${c} ÷ ${d}`,
        wrong,
        explanation: `Each ${ctx.one} takes ${d}, so the question is how many groups of ${d} make ${c}. That is ${c} ÷ ${d}, and ${name} fills ${q} ${ctx.many}.`,
        hint: `How many ${ctx.things} are there in all? How many go ${ctx.in} each ${ctx.one}?`,
      };
    },
  },
  {
    ...common,
    standards: [A2],
    id: 'math-3-division-meaning.expression-situation',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['division', 'equal-groups'],
    generate(r): FamilyItem {
      const { q, d, c } = quotient(r);
      const ctx = r.pick(CONTAINERS);
      const shares = (x: number, y: number) => `${x} ${ctx.things} put equally ${ctx.into} ${y} ${ctx.many}`;
      const groupsOf = (x: number, y: number) => `${x} ${ctx.things} put ${ctx.into} ${ctx.many} of ${y}`;
      // The reversed option takes the other meaning, so both are among the choices.
      const sharing = r.int(0, 1) === 0;
      const correct = sharing ? shares(c, d) : groupsOf(c, d);
      return {
        type: 'multiple_choice',
        prompt: `Which of these can ${c} ÷ ${d} describe?`,
        correct,
        wrong: [sharing ? groupsOf(d, c) : shares(d, c), `${c} ${ctx.things} with ${d} taken out`, `${c} ${ctx.many} with ${d} ${ctx.things} ${ctx.in} each`],
        explanation: sharing
          ? `${c} ÷ ${d} splits ${c} into equal groups. ${capital(correct)} makes ${d} equal groups, with ${q} ${ctx.things} ${ctx.in} each ${ctx.one}.`
          : `${c} ÷ ${d} splits ${c} into equal groups. ${capital(correct)} makes groups of ${d}, and there are ${q} ${ctx.many}.`,
        hint: `Which of these splits ${c} into equal groups?`,
      };
    },
  },
  {
    ...common,
    standards: [A2],
    id: 'math-3-division-meaning.quotient-meaning',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['division', 'equal-groups', 'reasoning'],
    generate(r): FamilyItem {
      const { q, d, c } = quotient(r);
      const name = r.pick(NAMES);
      const ctx = r.pick(CONTAINERS);
      const fills = `How many ${ctx.many} ${name} fills`;
      const each = `How many ${ctx.things} go ${ctx.in} each ${ctx.one}`;
      const others = [`How many ${ctx.things} there are in all`, `How many ${ctx.things} are left`] as const;
      const hint = `Act it out: put ${c} counters into groups the way the story does. What do you count to get ${q}?`;
      if (r.int(0, 1) === 0) {
        return {
          type: 'multiple_choice',
          prompt: `${name} puts ${c} ${ctx.things} equally ${ctx.into} ${d} ${ctx.many}. ${c} ÷ ${d} = ${q}. What does the ${q} tell?`,
          correct: each,
          wrong: [fills, ...others],
          explanation: `${c} ÷ ${d} splits the ${c} ${ctx.things} into ${d} equal groups, one for each ${ctx.one}. So the ${q} is how many ${ctx.things} go ${ctx.in} each ${ctx.one}.`,
          hint,
        };
      }
      return {
        type: 'multiple_choice',
        prompt: `${name} puts ${c} ${ctx.things} ${ctx.into} ${ctx.many}, with ${d} ${ctx.in} each ${ctx.one}. ${c} ÷ ${d} = ${q}. What does the ${q} tell?`,
        correct: fills,
        wrong: [each, ...others],
        explanation: `${c} ÷ ${d} asks how many groups of ${d} make ${c}. Each ${ctx.one} holds ${d}, so the ${q} is how many ${ctx.many} ${name} fills.`,
        hint,
      };
    },
  },
];
