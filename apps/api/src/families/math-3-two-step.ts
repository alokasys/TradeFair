/**
 * math-3-two-step-word-problems: CCSS 3.OA.D.8, built to the item spec in
 * content/specs/math/3/OA.md. Every number stays within 100. Wrong equations
 * and wrong estimates come from the misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const D8 = 'CCSS.MATH.CONTENT.3.OA.D.8';

const common = {
  version: 1,
  skillId: 'math-3-two-step-word-problems',
  subject: 'math',
  gradeLevel: '3',
} as const;

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const FRIENDS = ['a friend', 'a classmate', 'a neighbor', 'a cousin'];

// The letter for the unknown is the first letter of the things counted, so
// none may start with a letter that looks like a digit (o, l) or like × (x).
const PACKS = [
  { things: 'stickers', one: 'pack', many: 'packs' },
  { things: 'crayons', one: 'box', many: 'boxes' },
  { things: 'cards', one: 'pack', many: 'packs' },
  { things: 'pencils', one: 'box', many: 'boxes' },
  { things: 'marbles', one: 'bag', many: 'bags' },
  { things: 'beads', one: 'bag', many: 'bags' },
  { things: 'buttons', one: 'jar', many: 'jars' },
] as const;
const ITEMS = ['notebooks', 'books', 'toy cars', 'tickets', 'plants', 'puzzles'];
const CONTAINERS = [
  { things: 'apples', into: 'into', in: 'in', one: 'bag', many: 'bags' },
  { things: 'marbles', into: 'into', in: 'in', one: 'jar', many: 'jars' },
  { things: 'cookies', into: 'onto', in: 'on', one: 'plate', many: 'plates' },
  { things: 'pencils', into: 'into', in: 'in', one: 'cup', many: 'cups' },
  { things: 'shells', into: 'into', in: 'in', one: 'bucket', many: 'buckets' },
] as const;
const FRUIT = ['apples', 'pears', 'peaches', 'plums', 'mangoes'];
const BASKETS = [
  { one: 'basket', many: 'baskets' },
  { one: 'bag', many: 'bags' },
  { one: 'box', many: 'boxes' },
] as const;
const SHARED = ['stickers', 'cards', 'marbles', 'crackers', 'grapes'];

// Factors 2–9, never both 2: with 2 and 2, adding them gives the same as
// multiplying, so an "adds instead" wrong equation would also be right.
const fact = (r: Rng) => {
  for (;;) {
    const a = r.int(2, 9);
    const b = r.int(2, 9);
    if (a !== 2 || b !== 2) return { a, b };
  }
};

interface TwoStep {
  story: string;
  question: string;
  unknown: string;
  letter: string;
  answer: number;
  equation: string;
  wrong: [string, string, string];
  steps: string;
  order: string;
  hint: string;
}

const MULTIPLY_FIRST = 'Multiplying comes before adding or subtracting, so it needs no parentheses.';
const DIVIDE_FIRST = 'Dividing comes before adding or subtracting, so it needs no parentheses.';
const PARENTHESES = 'The parentheses make that first step happen first.';

const STORIES: ((r: Rng) => TwoStep)[] = [
  // × then −
  (r) => {
    const { a, b } = fact(r);
    const total = a * b;
    const c = r.int(2, total - 1);
    const name = r.pick(NAMES);
    const p = r.pick(PACKS);
    const L = p.things[0]!;
    return {
      story: `${name} has ${a} ${p.many} of ${b} ${p.things}. ${name} gives ${c} ${p.things} to ${r.pick(FRIENDS)}.`,
      question: `How many ${p.things} does ${name} have left?`,
      unknown: `the number of ${p.things} ${name} has left`,
      letter: L,
      answer: total - c,
      equation: `${a} × ${b} − ${c} = ${L}`,
      wrong: [`${a} × ${b} = ${L}`, `${a} × ${b} + ${c} = ${L}`, `${a} + ${b} − ${c} = ${L}`],
      steps: `First, ${a} × ${b} = ${total} ${p.things}. Then ${total} − ${c} = ${total - c}.`,
      order: MULTIPLY_FIRST,
      hint: `First find how many ${p.things} are in the ${p.many}.`,
    };
  },
  // × then +
  (r) => {
    const { a, b } = fact(r);
    const total = a * b;
    const c = r.int(2, Math.min(40, 100 - total));
    const name = r.pick(NAMES);
    const p = r.pick(PACKS);
    const L = p.things[0]!;
    return {
      story: `${name} has ${a} ${p.many} of ${b} ${p.things}. ${name} finds ${c} more ${p.things}.`,
      question: `How many ${p.things} does ${name} have now?`,
      unknown: `the number of ${p.things} ${name} has now`,
      letter: L,
      answer: total + c,
      equation: `${a} × ${b} + ${c} = ${L}`,
      wrong: [`${a} × ${b} = ${L}`, `${a} × ${b} − ${c} = ${L}`, `${a} + ${b} + ${c} = ${L}`],
      steps: `First, ${a} × ${b} = ${total} ${p.things}. Then ${total} + ${c} = ${total + c}.`,
      order: MULTIPLY_FIRST,
      hint: `First find how many ${p.things} are in the ${p.many}.`,
    };
  },
  // money: a whole number of tens, minus a product. Never twice the cost:
  // then the change equals the cost, and "only the first step" is right too.
  (r) => {
    let a: number, b: number, m: number;
    do {
      ({ a, b } = fact(r));
      const tens = Math.floor((a * b) / 10);
      m = 10 * r.int(tens + 1, Math.min(10, tens + 3));
    } while (m === 2 * a * b);
    const cost = a * b;
    const name = r.pick(NAMES);
    const item = r.pick(ITEMS);
    return {
      story: `${name} has $${m}. ${name} buys ${a} ${item} that cost $${b} each.`,
      question: `How many dollars does ${name} have left?`,
      unknown: `the number of dollars ${name} has left`,
      letter: 'd',
      answer: m - cost,
      equation: `${m} − ${a} × ${b} = d`,
      wrong: [`${a} × ${b} = d`, `${m} − ${a} − ${b} = d`, `${m} + ${a} × ${b} = d`],
      steps: `First, the ${item} cost ${a} × ${b} = ${cost} dollars. Then ${m} − ${cost} = ${m - cost}.`,
      order: MULTIPLY_FIRST,
      hint: `First find how much the ${item} cost in all.`,
    };
  },
  // + then ÷
  (r) => {
    const d = r.int(2, 9);
    const q = r.int(2, 9);
    const total = d * q;
    const x = r.int(2, total - 2);
    const y = total - x;
    const name = r.pick(NAMES);
    const c = r.pick(CONTAINERS);
    const L = c.things[0]!;
    return {
      story: `${name} has ${x} ${c.things} and gets ${y} more. ${name} puts them equally ${c.into} ${d} ${c.many}.`,
      question: `How many ${c.things} go ${c.in} each ${c.one}?`,
      unknown: `the number of ${c.things} ${c.in} each ${c.one}`,
      letter: L,
      answer: q,
      equation: `(${x} + ${y}) ÷ ${d} = ${L}`,
      wrong: [`${x} + ${y} = ${L}`, `${x} + ${y} ÷ ${d} = ${L}`, `(${x} + ${y}) × ${d} = ${L}`],
      steps: `First, ${x} + ${y} = ${total} ${c.things}. Then ${total} ÷ ${d} = ${q}.`,
      order: PARENTHESES,
      hint: `First find how many ${c.things} there are in all.`,
    };
  },
  // − then ÷
  (r) => {
    const d = r.int(2, 9);
    const q = r.int(2, 9);
    const good = d * q;
    const y = r.int(2, Math.min(20, 100 - good));
    const x = good + y;
    const name = r.pick(NAMES);
    const fruit = r.pick(FRUIT);
    const box = r.pick(BASKETS);
    const L = fruit[0]!;
    return {
      story: `${name} picks ${x} ${fruit}, and ${y} of them are bad. ${name} puts the good ones equally into ${d} ${box.many}.`,
      question: `How many ${fruit} go in each ${box.one}?`,
      unknown: `the number of ${fruit} in each ${box.one}`,
      letter: L,
      answer: q,
      equation: `(${x} − ${y}) ÷ ${d} = ${L}`,
      wrong: [`${x} − ${y} = ${L}`, `${x} − ${y} ÷ ${d} = ${L}`, `(${x} + ${y}) ÷ ${d} = ${L}`],
      steps: `First, ${x} − ${y} = ${good} good ${fruit}. Then ${good} ÷ ${d} = ${q}.`,
      order: PARENTHESES,
      hint: `First find how many good ${fruit} there are.`,
    };
  },
  // + then ×
  (r) => {
    let x: number, y: number, n: number;
    do {
      x = r.int(2, 9);
      y = r.int(2, 9);
      n = r.int(2, 9);
    } while ((x === 2 && y === 2) || (x + y) * n > 100);
    const per = x + y;
    const name = r.pick(NAMES);
    const p = r.pick(PACKS);
    const L = p.things[0]!;
    return {
      story: `One ${p.one} has ${x} red ${p.things} and ${y} blue ${p.things}. ${name} buys ${n} ${p.many}.`,
      question: `How many ${p.things} does ${name} buy in all?`,
      unknown: `the number of ${p.things} ${name} buys`,
      letter: L,
      answer: per * n,
      equation: `(${x} + ${y}) × ${n} = ${L}`,
      wrong: [`${x} + ${y} = ${L}`, `${x} + ${y} × ${n} = ${L}`, `${x} × ${y} × ${n} = ${L}`],
      steps: `First, one ${p.one} has ${x} + ${y} = ${per} ${p.things}. Then ${per} × ${n} = ${per * n}.`,
      order: PARENTHESES,
      hint: `First find how many ${p.things} are in one ${p.one}.`,
    };
  },
  // ÷ then +
  (r) => {
    const d = r.int(2, 9);
    const e = r.int(2, 9);
    const t = d * e;
    const c = r.int(2, 9);
    const name = r.pick(NAMES);
    const things = r.pick(SHARED);
    const L = things[0]!;
    return {
      story: `${name} shares ${t} ${things} equally among ${d} friends. Then the teacher gives each friend ${c} more ${things}.`,
      question: `How many ${things} does each friend have now?`,
      unknown: `the number of ${things} each friend has now`,
      letter: L,
      answer: e + c,
      equation: `${t} ÷ ${d} + ${c} = ${L}`,
      wrong: [`${t} ÷ ${d} = ${L}`, `${t} ÷ ${d} − ${c} = ${L}`, `${t} ÷ (${d} + ${c}) = ${L}`],
      steps: `First, ${t} ÷ ${d} = ${e} ${things} for each friend. Then ${e} + ${c} = ${e + c}.`,
      order: DIVIDE_FIRST,
      hint: `First find how many ${things} each friend gets at the start.`,
    };
  },
];

const twoStep = (r: Rng) => r.pick(STORIES)(r);

// Additive stories for estimating: each gives the start, then two changes.
// sign is +1 for a change that adds and −1 for one that takes away.
const ESTIMATE_STORIES = [
  {
    signs: [-1, 1],
    story: (x: number, y: number, z: number) => `A bus has ${x} people on it. At the first stop, ${y} people get off and ${z} people get on.`,
    question: 'How many people are on the bus now?',
  },
  {
    signs: [1, -1],
    story: (x: number, y: number, z: number) => `A library shelf has ${x} books. The library adds ${y} new books, and then ${z} books are checked out.`,
    question: 'How many books are on the shelf now?',
  },
  {
    signs: [-1, -1],
    story: (x: number, y: number, z: number) => `A baker makes ${x} muffins. The baker sells ${y} muffins in the morning and ${z} muffins in the afternoon.`,
    question: 'How many muffins are left?',
  },
  {
    signs: [1, 1],
    story: (x: number, y: number, z: number) => `A class collects ${x} cans on Monday, ${y} cans on Tuesday and ${z} cans on Wednesday.`,
    question: 'How many cans does the class collect in all?',
  },
] as const;

const nearestTen = (n: number) => Math.round(n / 10) * 10;
const sign = (s: number) => (s > 0 ? '+' : '−');

export const twoStepFamilies: ItemFamily[] = [
  {
    ...common,
    standards: [D8],
    id: 'math-3-two-step-word-problems.solve',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['word-problem', 'two-step'],
    generate(r): FamilyItem {
      const s = twoStep(r);
      return {
        type: 'fill_blank',
        prompt: `${s.story} ${s.question}`,
        answer: s.answer,
        explanation: `${s.steps} As one equation: ${s.equation}, so ${s.letter} = ${s.answer}.`,
        hint: s.hint,
      };
    },
  },
  {
    ...common,
    standards: [D8],
    id: 'math-3-two-step-word-problems.equation',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['word-problem', 'two-step', 'equations'],
    generate(r): FamilyItem {
      const s = twoStep(r);
      return {
        type: 'multiple_choice',
        prompt: `${s.story} Which equation finds ${s.letter}, ${s.unknown}?`,
        correct: s.equation,
        wrong: s.wrong,
        explanation: `${s.steps} As one equation: ${s.equation}. ${s.order} So ${s.letter} = ${s.answer}.`,
        hint: 'What do you find first, and what do you do with it next?',
      };
    },
  },
  {
    ...common,
    standards: [D8],
    id: 'math-3-two-step-word-problems.reasonable',
    dok: 3,
    difficultyTier: 'hard',
    tags: ['word-problem', 'two-step', 'estimation'],
    generate(r): FamilyItem {
      const t = r.pick(ESTIMATE_STORIES);
      const [s1, s2] = t.signs;
      const reasonable = r.int(0, 1) === 0;
      const wrongKind = r.int(0, 1);
      for (;;) {
        const x = r.int(20, 99);
        const y = r.int(11, 49);
        // From 15, so the last change rounds to at least 20 and doing only
        // the first step moves the estimate a long way.
        const z = r.int(15, 49);
        const firstStep = x + s1 * y;
        const exact = firstStep + s2 * z;
        const [rx, ry, rz] = [nearestTen(x), nearestTen(y), nearestTen(z)];
        const estimate = rx + s1 * ry + s2 * rz;
        const firstEstimate = rx + s1 * ry;
        // Wrong answers students give: only the first step, or the second step the wrong way round.
        const claimed = reasonable ? exact : wrongKind === 0 ? firstStep : firstStep - s2 * z;
        // An estimate of 30 or more, so "within 10" stays a fair meaning of close.
        const ok =
          [firstStep, exact, estimate, firstEstimate, claimed].every((v) => v >= 1 && v <= 100) &&
          estimate >= 30 &&
          Math.abs(exact - estimate) <= 10 &&
          (reasonable || Math.abs(claimed - estimate) >= 20);
        if (!ok) continue;
        const name = r.pick(NAMES);
        const options = [
          `Yes. It should be about ${estimate}.`,
          `No. It should be about ${estimate}.`,
          `Yes. It should be about ${firstEstimate}.`,
          `No. It should be about ${firstEstimate}.`,
        ];
        const right = reasonable ? 0 : 1;
        return {
          type: 'multiple_choice',
          prompt: `${t.story(x, y, z)} ${t.question} ${name} works it out and gets ${claimed}. Round each number to the nearest ten to check. Is ${claimed} reasonable?`,
          correct: options[right]!,
          wrong: options.filter((_, i) => i !== right) as [string, string, string],
          explanation: `${x} is about ${rx}, ${y} is about ${ry}, and ${z} is about ${rz}. ${rx} ${sign(s1)} ${ry} ${sign(s2)} ${rz} = ${estimate}. ${claimed} is ${reasonable ? 'close to' : 'far from'} ${estimate}, so it is ${reasonable ? '' : 'not '}reasonable. The exact answer is ${x} ${sign(s1)} ${y} ${sign(s2)} ${z} = ${exact}.`,
          hint: 'Round each number to the nearest ten, then do the same two steps with the rounded numbers.',
        };
      }
    },
  },
];
