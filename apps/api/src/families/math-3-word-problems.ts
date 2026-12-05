/**
 * math-3-multiply-divide-word-problems: CCSS 3.OA.A.3, built to the item
 * spec in content/specs/math/3/OA.md. Every family mixes the three
 * situations of CCSS Glossary Table 2 (equal groups, arrays, measurement),
 * with the unknown in each position: the product, the group size, or the
 * number of groups. Wrong options in the equation family come from the
 * misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const A3 = 'CCSS.MATH.CONTENT.3.OA.A.3';

const common = {
  version: 1,
  skillId: 'math-3-multiply-divide-word-problems',
  subject: 'math',
  gradeLevel: '3',
  dok: 2,
} as const;

// Groups and group size from 2–9 (our choice, as in the other grade-3
// families): 1 gives the answer away, and every total stays within 81.
const sizes = (r: Rng) => {
  const groups = r.int(2, 9);
  const size = r.int(2, 9);
  return { groups, size, total: groups * size };
};

// Different, for the equation family: with 2 groups of 2, "4 − 2" and
// "2 + ? = 4" would also give the answer.
const differentSizes = (r: Rng) => {
  for (;;) {
    const s = sizes(r);
    if (s.groups !== s.size) return s;
  }
};

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];

const GROUPS = [
  { things: 'apples', in: 'in', into: 'into', one: 'bag', many: 'bags' },
  { things: 'pencils', in: 'in', into: 'into', one: 'box', many: 'boxes' },
  { things: 'marbles', in: 'in', into: 'into', one: 'jar', many: 'jars' },
  { things: 'stickers', in: 'on', into: 'onto', one: 'page', many: 'pages' },
  { things: 'cookies', in: 'on', into: 'onto', one: 'plate', many: 'plates' },
  { things: 'shells', in: 'in', into: 'into', one: 'bucket', many: 'buckets' },
  { things: 'flowers', in: 'in', into: 'into', one: 'vase', many: 'vases' },
] as const;

const ARRAYS = [
  { things: 'desks', where: 'in a classroom', placed: 'set out' },
  { things: 'chairs', where: 'in the school hall', placed: 'set out' },
  { things: 'muffins', where: 'on a baking tray', placed: 'lined up' },
  { things: 'tiles', where: 'on a wall', placed: 'laid' },
  { things: 'cars', where: 'in a parking lot', placed: 'parked' },
  { things: 'plants', where: 'in a garden', placed: 'planted' },
  { things: 'stamps', where: 'on a sheet', placed: 'printed' },
] as const;

const MEASURES = [
  { material: 'ribbon', unit: 'inches' },
  { material: 'string', unit: 'inches' },
  { material: 'yarn', unit: 'feet' },
  { material: 'rope', unit: 'feet' },
  { material: 'wire', unit: 'centimeters' },
  { material: 'fabric', unit: 'meters' },
] as const;

type Situation = 'groups' | 'array' | 'measure';
const SITUATIONS: readonly Situation[] = ['groups', 'array', 'measure'];

/** A story where the total is unknown. */
function productStory(r: Rng, groups: number, size: number) {
  const total = groups * size;
  const name = r.pick(NAMES);
  const situation = r.pick(SITUATIONS);
  if (situation === 'groups') {
    const c = r.pick(GROUPS);
    return {
      prompt: `${name} has ${groups} ${c.many} with ${size} ${c.things} ${c.in} each ${c.one}. How many ${c.things} does ${name} have in all?`,
      explanation: `${groups} ${c.many} with ${size} ${c.things} ${c.in} each is ${groups} groups of ${size}: ${groups} × ${size} = ${total} ${c.things}.`,
      hint: `How many ${c.many} are there, and how many ${c.things} are ${c.in} each one?`,
    };
  }
  if (situation === 'array') {
    const c = r.pick(ARRAYS);
    return {
      prompt: `There are ${groups} rows of ${c.things} ${c.where}, with ${size} ${c.things} in each row. How many ${c.things} are there in all?`,
      explanation: `${groups} rows of ${size} make ${groups} × ${size} = ${total} ${c.things}.`,
      hint: 'How many rows are there, and how many are in each row?',
    };
  }
  const c = r.pick(MEASURES);
  return {
    prompt: `${name} cuts ${groups} pieces of ${c.material}. Each piece is ${size} ${c.unit} long. How many ${c.unit} of ${c.material} does ${name} use in all?`,
    explanation: `${groups} pieces that are each ${size} ${c.unit} long make ${groups} × ${size} = ${total} ${c.unit}.`,
    hint: 'How many pieces are there, and how long is each one?',
  };
}

/** A story where the size of each group is unknown: the total is shared into a known number of groups. */
function groupSizeStory(r: Rng, total: number, groups: number) {
  const size = total / groups;
  const name = r.pick(NAMES);
  const situation = r.pick(SITUATIONS);
  if (situation === 'groups') {
    const c = r.pick(GROUPS);
    return {
      story: `${name} puts ${total} ${c.things} equally ${c.into} ${groups} ${c.many}.`,
      question: `How many ${c.things} go ${c.in} each ${c.one}?`,
      explanation: `Sharing ${total} ${c.things} equally ${c.into} ${groups} ${c.many} is ${total} ÷ ${groups} = ${size}, so each ${c.one} gets ${size}. Check: ${groups} × ${size} = ${total}.`,
      hint: `Share the ${total} ${c.things} ${c.into} ${groups} ${c.many}, one at a time. How many end up ${c.in} each ${c.one}?`,
      unknown: `the number of ${c.things} ${c.in} each ${c.one}`,
    };
  }
  if (situation === 'array') {
    const c = r.pick(ARRAYS);
    return {
      story: `There are ${total} ${c.things} ${c.where}, ${c.placed} in ${groups} equal rows.`,
      question: `How many ${c.things} are in each row?`,
      explanation: `Splitting ${total} ${c.things} into ${groups} equal rows is ${total} ÷ ${groups} = ${size}, so each row has ${size}. Check: ${groups} × ${size} = ${total}.`,
      hint: `Deal the ${total} ${c.things} into ${groups} rows, one at a time. How many end up in each row?`,
      unknown: `the number of ${c.things} in each row`,
    };
  }
  const c = r.pick(MEASURES);
  return {
    story: `${name} cuts ${total} ${c.unit} of ${c.material} into ${groups} pieces that are all the same length.`,
    question: `How many ${c.unit} long is each piece?`,
    explanation: `Cutting ${total} ${c.unit} into ${groups} equal pieces is ${total} ÷ ${groups} = ${size}, so each piece is ${size} ${c.unit} long. Check: ${groups} × ${size} = ${total}.`,
    hint: `What number times ${groups} makes ${total}?`,
    unknown: 'how long each piece is',
  };
}

/** A story where the number of groups is unknown: the total is split into groups of a known size. */
function groupCountStory(r: Rng, total: number, size: number) {
  const groups = total / size;
  const name = r.pick(NAMES);
  const situation = r.pick(SITUATIONS);
  if (situation === 'groups') {
    const c = r.pick(GROUPS);
    return {
      story: `${name} puts ${total} ${c.things} ${c.into} ${c.many}, with ${size} ${c.in} each ${c.one}.`,
      question: `How many ${c.many} does ${name} fill?`,
      explanation: `Making groups of ${size} from ${total} ${c.things} is ${total} ÷ ${size} = ${groups}, so ${name} fills ${groups} ${c.many}. Check: ${groups} × ${size} = ${total}.`,
      hint: `How many groups of ${size} can you make from ${total}?`,
      unknown: `the number of ${c.many}`,
    };
  }
  if (situation === 'array') {
    const c = r.pick(ARRAYS);
    return {
      story: `There are ${total} ${c.things} ${c.where}, ${c.placed} in rows of ${size}.`,
      question: 'How many rows are there?',
      explanation: `Making rows of ${size} from ${total} ${c.things} is ${total} ÷ ${size} = ${groups}, so there are ${groups} rows. Check: ${groups} × ${size} = ${total}.`,
      hint: `How many rows of ${size} can you make from ${total}?`,
      unknown: 'the number of rows',
    };
  }
  const c = r.pick(MEASURES);
  return {
    story: `${name} cuts ${total} ${c.unit} of ${c.material} into pieces that are each ${size} ${c.unit} long.`,
    question: `How many pieces does ${name} get?`,
    explanation: `Making pieces of ${size} ${c.unit} from ${total} ${c.unit} is ${total} ÷ ${size} = ${groups}, so ${name} gets ${groups} pieces. Check: ${groups} × ${size} = ${total}.`,
    hint: `How many times does ${size} fit into ${total}?`,
    unknown: 'the number of pieces',
  };
}

export const wordProblemFamilies: ItemFamily[] = [
  {
    ...common,
    standards: [A3],
    id: 'math-3-multiply-divide-word-problems.product',
    difficultyTier: 'easy',
    tags: ['word-problem', 'multiplication'],
    generate(r): FamilyItem {
      const { groups, size, total } = sizes(r);
      const s = productStory(r, groups, size);
      return { type: 'fill_blank', prompt: s.prompt, answer: total, explanation: s.explanation, hint: s.hint };
    },
  },
  {
    ...common,
    standards: [A3],
    id: 'math-3-multiply-divide-word-problems.group-size',
    difficultyTier: 'medium',
    tags: ['word-problem', 'division'],
    generate(r): FamilyItem {
      const { groups, size, total } = sizes(r);
      const s = groupSizeStory(r, total, groups);
      return {
        type: 'fill_blank',
        prompt: `${s.story} ${s.question}`,
        answer: size,
        explanation: s.explanation,
        hint: s.hint,
      };
    },
  },
  {
    ...common,
    standards: [A3],
    id: 'math-3-multiply-divide-word-problems.group-count',
    difficultyTier: 'medium',
    tags: ['word-problem', 'division'],
    generate(r): FamilyItem {
      const { groups, size, total } = sizes(r);
      const s = groupCountStory(r, total, size);
      return {
        type: 'fill_blank',
        prompt: `${s.story} ${s.question}`,
        answer: groups,
        explanation: s.explanation,
        hint: s.hint,
      };
    },
  },
  {
    ...common,
    standards: [A3],
    id: 'math-3-multiply-divide-word-problems.equation',
    difficultyTier: 'hard',
    tags: ['word-problem', 'equations'],
    generate(r): FamilyItem {
      const { groups, size, total } = differentSizes(r);
      const sizeUnknown = r.int(0, 1) === 0;
      const s = sizeUnknown ? groupSizeStory(r, total, groups) : groupCountStory(r, total, size);
      const given = sizeUnknown ? groups : size;
      const answer = sizeUnknown ? size : groups;
      const multiplication = sizeUnknown ? `${groups} × ? = ${total}` : `? × ${size} = ${total}`;
      const divisionForm = r.int(0, 1) === 0;
      return {
        type: 'multiple_choice',
        prompt: `${s.story} ${s.question} Which equation fits this story? The ? stands for the answer.`,
        correct: divisionForm ? `${total} ÷ ${given} = ?` : multiplication,
        wrong: divisionForm
          ? [`${total} × ${given} = ?`, `${given} ÷ ${total} = ?`, `${total} − ${given} = ?`]
          : [`${total} × ${given} = ?`, `${given} + ? = ${total}`, `? ÷ ${given} = ${total}`],
        explanation: `The total is ${total}, and the ? is ${s.unknown}. So ${multiplication}, which is the same as ${total} ÷ ${given} = ?. The answer is ${answer}.`,
        hint: `Which number is the total? Is the ? the number of groups, or the number in each group?`,
      };
    },
  },
];
