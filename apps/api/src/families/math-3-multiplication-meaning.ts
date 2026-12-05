/**
 * math-3-multiplication-meaning: CCSS 3.OA.A.1, built to the item spec in
 * content/specs/math/3/OA.md. "4 × 6" is read as 4 groups of 6, the CCSS
 * convention. Every wrong option comes from a misconception the spec lists;
 * the swapped product (6 groups of 4) is never offered, because it is equal
 * in value and calling it wrong would be unfair.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const A1 = 'CCSS.MATH.CONTENT.3.OA.A.1';

const common = { version: 1, skillId: 'math-3-multiplication-meaning', subject: 'math', gradeLevel: '3' } as const;

// Both from 2–9 (our choice): a group of 1 or 0 doesn't look like a group
// yet. They differ, or "6 × 6" for 4 bags of 6 would be right.
const groupsOf = (r: Rng, minGroups: number) => {
  for (;;) {
    const g = r.int(minGroups, 9);
    const s = r.int(2, 9);
    if (g !== s) return { g, s, total: g * s };
  }
};

const added = (s: number, times: number) => Array.from({ length: times }, () => s).join(' + ');

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const GROUPS = [
  { things: 'apples', in: 'in', one: 'bag', many: 'bags' },
  { things: 'pencils', in: 'in', one: 'box', many: 'boxes' },
  { things: 'cookies', in: 'on', one: 'plate', many: 'plates' },
  { things: 'stickers', in: 'on', one: 'page', many: 'pages' },
  { things: 'marbles', in: 'in', one: 'jar', many: 'jars' },
  { things: 'players', in: 'on', one: 'team', many: 'teams' },
  { things: 'chairs', in: 'in', one: 'row', many: 'rows' },
  { things: 'flowers', in: 'in', one: 'vase', many: 'vases' },
] as const;
type Group = (typeof GROUPS)[number];

const each = (ctx: Group, g: number, s: number) => `${g} ${ctx.many} with ${s} ${ctx.things} ${ctx.in} each ${ctx.one}`;
const inAll = (ctx: Group, g: number, s: number) => `${g} ${ctx.many} with ${s} ${ctx.things} in all`;
const capital = (t: string) => t[0]!.toUpperCase() + t.slice(1);

export const multiplicationMeaningFamilies: ItemFamily[] = [
  {
    ...common,
    standards: [A1],
    id: 'math-3-multiplication-meaning.situation-expression',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['multiplication', 'equal-groups'],
    generate(r): FamilyItem {
      // From 3 groups, so one group fewer (the miscount) is still a sum.
      const { g, s, total } = groupsOf(r, 3);
      const wrong: [string, string, string] = [`${g} + ${s}`, `${s} × ${s}`, added(s, g - 1)];
      if (r.int(0, 2) === 0) {
        const name = r.pick(NAMES);
        return {
          type: 'multiple_choice',
          prompt: `${name} starts at 0 on a number line and makes ${g} jumps of ${s}. Which expression shows where ${name} lands?`,
          correct: `${g} × ${s}`,
          wrong,
          explanation: `${g} jumps of ${s} are ${g} equal groups of ${s}, so the expression is ${g} × ${s}. ${name} lands on ${total}.`,
          hint: 'How many jumps are there? How long is each jump?',
        };
      }
      const ctx = r.pick(GROUPS);
      return {
        type: 'multiple_choice',
        prompt: `Which expression shows ${each(ctx, g, s)}?`,
        correct: `${g} × ${s}`,
        wrong,
        explanation: `There are ${g} equal groups with ${s} in each group, so the expression is ${g} × ${s}. That is ${s} added ${g} times, ${total} ${ctx.things} in all.`,
        hint: `How many ${ctx.many} are there? How many ${ctx.things} are ${ctx.in} each ${ctx.one}?`,
      };
    },
  },
  {
    ...common,
    standards: [A1],
    id: 'math-3-multiplication-meaning.expression-situation',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['multiplication', 'equal-groups'],
    generate(r): FamilyItem {
      const { g, s, total } = groupsOf(r, 2);
      const ctx = r.pick(GROUPS);
      return {
        type: 'multiple_choice',
        prompt: `Which of these matches ${g} × ${s}?`,
        correct: each(ctx, g, s),
        wrong: [
          each(ctx, s, s),
          inAll(ctx, g, s),
          `${g} ${ctx.things} ${ctx.in} one ${ctx.one} and ${s} ${ctx.things} ${ctx.in} another`,
        ],
        explanation: `${g} × ${s} means ${g} groups with ${s} in each group. ${capital(each(ctx, g, s))} is ${g} groups of ${s}, ${total} ${ctx.things} in all.`,
        hint: `In ${g} × ${s}, the first number tells how many groups there are. What does the second number tell?`,
      };
    },
  },
  {
    ...common,
    standards: [A1],
    id: 'math-3-multiplication-meaning.representations',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['multiplication', 'equal-groups', 'arrays', 'repeated-addition'],
    generate(r): FamilyItem {
      const { g, s, total } = groupsOf(r, 2);
      const ctx = r.pick(GROUPS);
      const miscount = g === 2 ? 3 : g - 1;
      const shows = [each(ctx, g, s), `${g} rows of ${s} dots`, added(s, g), `${g} jumps of ${s} on a number line`];
      const doesNot: [string, string][] = [
        [`${g} + ${s}`, `${g} + ${s} adds the two numbers instead of making groups.`],
        [added(s, miscount), `${added(s, miscount)} is ${miscount} groups of ${s}, not ${g}.`],
        [`${s} rows of ${s} dots`, `${s} rows of ${s} dots uses ${s} for both numbers.`],
        [inAll(ctx, g, s), `${capital(inAll(ctx, g, s))} has only ${s} ${ctx.things}, not ${s} ${ctx.in} each ${ctx.one}.`],
      ];
      // Two or three right, so counting how many to pick doesn't help.
      const right = r.shuffle(shows).slice(0, r.int(2, 3));
      const wrong = r.shuffle(doesNot).slice(0, 5 - right.length);
      return {
        type: 'multi_select',
        prompt: `Which of these show ${g} × ${s}? Select all that apply.`,
        correct: right,
        wrong: wrong.map(([text]) => text),
        explanation: `${g} × ${s} means ${g} equal groups of ${s}, which is ${total} in all. ${wrong.map(([, why]) => why).join(' ')}`,
        hint: `For each one, ask: are there ${g} equal groups, with ${s} in each group?`,
      };
    },
  },
];
