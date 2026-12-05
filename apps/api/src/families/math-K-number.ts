/**
 * Kindergarten number (K.CC, K.OA, K.NBT): counting to 20, one more, the
 * pairs that make a number, making 10, and teen numbers as ten and some more.
 * Like Pre-K's, the questions are pictures a child can count: emoji at the
 * end of the prompt, in rows of five, which the session page shows under the
 * words. A ten-frame is two rows of five, with ⚪ for an empty box.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { COUNTABLE, group, nearby, type Pic } from './prek.js';

const base = { version: 1, gradeLevel: 'K', subject: 'math' as const, dok: 1 as const, difficultyTier: 'easy' as const };

const NAMES = ['Ana', 'Ben', 'Mia', 'Leo', 'Sam', 'Zoe', 'Max', 'Eva', 'Kai', 'Ivy'];
const there = (n: number, p: { one: string; many: string }) => (n === 1 ? `is 1 ${p.one}` : `are ${n} ${p.many}`);

/** Three wrong numbers: the likely mistakes first, then numbers near the answer. */
function wrongs(r: Rng, answer: number, mistakes: number[], lo: number, hi: number): [string, string, string] {
  const out: number[] = [];
  for (const x of [...mistakes, ...nearby(r, answer, lo, hi)]) if (x !== answer && x >= lo && x <= hi && !out.includes(x)) out.push(x);
  return out.slice(0, 3).map(String) as [string, string, string];
}

/** The rectangles of 2 to 5 rows of 2 to 5 that hold exactly n. */
const rectangles = (n: number) => [2, 3, 4, 5].flatMap((rows) => (n % rows === 0 && n / rows >= 2 && n / rows <= 5 ? [[rows, n / rows] as const] : []));
const rectangle = (e: string, rows: number, cols: number) => Array.from({ length: rows }, () => e.repeat(cols)).join(' ');

const COUNTERS = [
  { e: '🔴', name: 'red' },
  { e: '🔵', name: 'blue' },
  { e: '🟢', name: 'green' },
  { e: '🟡', name: 'yellow' },
  { e: '🟣', name: 'purple' },
  { e: '🟠', name: 'orange' },
];
/** A ten-frame with its first n boxes filled. */
function tenFrame(e: string, n: number): string {
  const boxes = Array.from({ length: 10 }, (_, i) => (i < n ? e : '⚪'));
  return `${boxes.slice(0, 5).join('')} ${boxes.slice(5).join('')}`;
}

// Containers that are plainly empty, for a count of 0 (K.CC.A.3).
const EMPTY = [
  { e: '🪹', ask: 'How many eggs are in the nest?', why: 'The nest is empty, so there are 0 eggs.' },
  { e: '🫙', ask: 'How many cookies are in the jar?', why: 'The jar is empty, so there are 0 cookies.' },
  { e: '🧺', ask: 'How many apples are in the basket?', why: 'The basket is empty, so there are 0 apples.' },
];

const ARRIVALS: (Pic & { comes: string })[] = [
  { e: '🐸', one: 'frog', many: 'frogs', comes: 'hops in' },
  { e: '🦆', one: 'duck', many: 'ducks', comes: 'swims over' },
  { e: '🐝', one: 'bee', many: 'bees', comes: 'flies in' },
  { e: '🐶', one: 'dog', many: 'dogs', comes: 'runs over' },
  { e: '🐱', one: 'cat', many: 'cats', comes: 'walks in' },
  { e: '🐟', one: 'fish', many: 'fish', comes: 'swims in' },
  { e: '🐦', one: 'bird', many: 'birds', comes: 'flies in' },
  { e: '🐞', one: 'ladybug', many: 'ladybugs', comes: 'crawls in' },
];

const THINGS = [
  { e: '🖍️', one: 'crayon', many: 'crayons' },
  { e: '🐚', one: 'shell', many: 'shells' },
  { e: '🧱', one: 'block', many: 'blocks' },
  { e: '⭐', one: 'sticker', many: 'stickers' },
  { e: '🍓', one: 'berry', many: 'berries' },
];

// Moving or recounting never changes how many there are (K.CC.B.4.B).
const SAME_COUNT: ((name: string, n: number, many: string) => { prompt: string; why: string })[] = [
  (name, n, many) => ({
    prompt: `${name} counts ${n} ${many} in a row. Then ${name} puts them in a circle. How many ${many} are there now?`,
    why: `Moving them does not add or take away any, so there are still ${n}.`,
  }),
  (name, n, many) => ({
    prompt: `${name} counts ${n} ${many} from left to right. What number will ${name} get counting from right to left?`,
    why: `Counting in a different order gives the same number: ${n}.`,
  }),
  (name, n, many) => ({
    prompt: `${name} counts ${n} ${many}. Then ${name} mixes them up. How many ${many} are there now?`,
    why: `Mixing them up does not add or take away any, so there are still ${n}.`,
  }),
  (name, n, many) => ({
    prompt: `${name} has a pile of ${n} ${many}. ${name} spreads them out. How many ${many} are there now?`,
    why: `Spreading them out does not add or take away any, so there are still ${n}.`,
  }),
];

const PAIRS = [
  { all: 'pets', a: { e: '🐱', one: 'cat', many: 'cats' }, b: { e: '🐶', one: 'dog', many: 'dogs' } },
  { all: 'fruits', a: { e: '🍎', one: 'apple', many: 'apples' }, b: { e: '🍌', one: 'banana', many: 'bananas' } },
  { all: 'bugs', a: { e: '🐞', one: 'ladybug', many: 'ladybugs' }, b: { e: '🐝', one: 'bee', many: 'bees' } },
  { all: 'toys', a: { e: '🧸', one: 'teddy bear', many: 'teddy bears' }, b: { e: '⚽', one: 'ball', many: 'balls' } },
  { all: 'shapes', a: { e: '🔺', one: 'triangle', many: 'triangles' }, b: { e: '🟥', one: 'square', many: 'squares' } },
];

export const kindergartenNumberFamilies: ItemFamily[] = [
  {
    ...base,
    skillId: 'math-K-how-many',
    id: 'math-K-how-many.count',
    standards: ['CCSS.MATH.CONTENT.K.CC.B.5', 'CCSS.MATH.CONTENT.K.CC.A.3'],
    tags: ['counting'],
    generate(r): FamilyItem {
      if (r.int(0, 11) === 0) {
        const s = r.pick(EMPTY);
        return {
          type: 'multiple_choice',
          prompt: `${s.ask} ${s.e}`,
          correct: '0',
          wrong: ['1', '2', '3'],
          explanation: `${s.why} Zero means none.`,
          hint: 'Look closely. Is anything there?',
        };
      }
      const t = r.pick(COUNTABLE);
      const n = r.int(1, 20);
      const shapes = rectangles(n);
      const pictures = shapes.length && r.int(0, 1) === 0 ? rectangle(t.e, ...r.pick(shapes)) : group(t.e, n);
      return {
        type: 'multiple_choice',
        prompt: `How many ${t.many} are there? ${pictures}`,
        correct: String(n),
        wrong: wrongs(r, n, [], 1, 20),
        explanation: `Count each ${t.one} one time. The last number you say tells how many: there ${there(n, t)}.`,
        hint: 'Touch each one as you count. Count one row, then keep going.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-how-many',
    id: 'math-K-how-many.count-out',
    standards: ['CCSS.MATH.CONTENT.K.CC.B.5'],
    tags: ['counting'],
    generate(r): FamilyItem {
      const t = r.pick(COUNTABLE);
      const n = r.int(3, 15);
      const [a, b, c] = nearby(r, n, 1, 20);
      return {
        type: 'multiple_choice',
        prompt: `Which group has ${n} ${t.many}?`,
        correct: group(t.e, n),
        wrong: [group(t.e, a), group(t.e, b), group(t.e, c)],
        explanation: `Count each group one time. Only one of them ends on ${n}.`,
        hint: 'Count each group. Touch each one as you count.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-one-more',
    id: 'math-K-one-more.one-more',
    standards: ['CCSS.MATH.CONTENT.K.CC.B.4'],
    tags: ['counting', 'one-more'],
    generate(r): FamilyItem {
      const t = r.pick(ARRIVALS);
      const n = r.int(1, 19);
      return {
        type: 'multiple_choice',
        prompt: `There ${there(n, t)}. 1 more ${t.one} ${t.comes}. How many ${t.many} are there now? ${group(t.e, n)} · ${t.e}`,
        correct: String(n + 1),
        wrong: wrongs(r, n + 1, [n], 1, 20),
        explanation: `${n} and 1 more is ${n + 1}. When you count, each next number is 1 more: ${n}, ${n + 1}.`,
        hint: `Start at ${n} and count on one more.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-one-more',
    id: 'math-K-one-more.same-count',
    standards: ['CCSS.MATH.CONTENT.K.CC.B.4'],
    tags: ['counting', 'cardinality'],
    generate(r): FamilyItem {
      const n = r.int(4, 20);
      const t = r.pick(THINGS);
      const s = r.pick(SAME_COUNT)(r.pick(NAMES), n, t.many);
      return {
        type: 'multiple_choice',
        prompt: s.prompt,
        correct: String(n),
        wrong: wrongs(r, n, [n + 1, n - 1], 1, 20),
        explanation: s.why,
        hint: 'Did any get added or taken away?',
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-number-pairs',
    id: 'math-K-number-pairs.two-kinds',
    standards: ['CCSS.MATH.CONTENT.K.OA.A.3'],
    tags: ['addition', 'decomposing'],
    generate(r): FamilyItem {
      const p = r.pick(PAIRS);
      const [given, rest] = r.int(0, 1) === 0 ? [p.a, p.b] : [p.b, p.a];
      const n = r.int(2, 10);
      const a = r.int(1, n - 1);
      const b = n - a;
      return {
        type: 'multiple_choice',
        prompt: `There are ${n} ${p.all}. ${a === 1 ? `1 is a ${given.one}` : `${a} are ${given.many}`}. The rest are ${rest.many}. How many ${rest.many} are there? ${group(given.e, a)} · ${group(rest.e, b)}`,
        correct: String(b),
        wrong: wrongs(r, b, [a, n], 0, 10),
        explanation: `${a} and ${b} make ${n}: ${n} = ${a} + ${b}. So there ${there(b, rest)}.`,
        hint: `Count the ${rest.many} in the picture.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-number-pairs',
    id: 'math-K-number-pairs.equation',
    standards: ['CCSS.MATH.CONTENT.K.OA.A.3'],
    tags: ['addition', 'decomposing', 'equations'],
    generate(r): FamilyItem {
      const n = r.int(2, 10);
      const a = r.int(1, n - 1);
      const b = n - a;
      // Written as the standard records a split, "5 = 2 + 3". The session page shows pictures under the
      // words only after a "?" or ".", so "5 = ? + 2" goes without its dots.
      const first = r.int(0, 1) === 0;
      const equation = first ? `${n} = ${a} + ? ${group('🔵', n)}` : `${n} = ? + ${a}`;
      const answered = first ? `${n} = ${a} + ${b}` : `${n} = ${b} + ${a}`;
      return {
        type: 'multiple_choice',
        prompt: equation,
        correct: String(b),
        wrong: wrongs(r, b, [n + a, a], 0, 20),
        explanation: `${a} and ${b} make ${n}, so ${answered}.`,
        hint: first ? `Count ${a} ${a === 1 ? 'dot' : 'dots'}. How many dots are left?` : `Start at ${a} and count up to ${n}.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-number-pairs',
    id: 'math-K-number-pairs.another-way',
    standards: ['CCSS.MATH.CONTENT.K.OA.A.3'],
    tags: ['addition', 'decomposing'],
    generate(r): FamilyItem {
      const n = r.int(4, 10);
      const half = Math.floor(n / 2);
      const a = r.int(1, half);
      const x = r.pick(Array.from({ length: half }, (_, i) => i + 1).filter((v) => v !== a));
      const pair = (p: number, q: number) => (r.int(0, 1) === 0 ? `${p} and ${q}` : `${q} and ${p}`);
      // Pairs that make one more or one less: close, but not n.
      const near = [n - 1, n + 1].flatMap((s) => Array.from({ length: Math.floor(s / 2) }, (_, i) => [i + 1, s - i - 1] as const));
      const wrong = r.shuffle(near).slice(0, 3).map(([p, q]) => pair(p, q));
      return {
        type: 'multiple_choice',
        prompt: `${a} and ${n - a} make ${n}. Which two numbers also make ${n}?`,
        correct: pair(x, n - x),
        wrong: wrong as [string, string, string],
        explanation: `${x} + ${n - x} = ${n}, so ${x} and ${n - x} make ${n} too. ${n} = ${a} + ${n - a} and ${n} = ${x} + ${n - x}.`,
        hint: `Try another first number. What goes with it to make ${n}?`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-make-ten',
    id: 'math-K-make-ten.ten-frame',
    standards: ['CCSS.MATH.CONTENT.K.OA.A.4'],
    tags: ['addition', 'make-ten'],
    generate(r): FamilyItem {
      const n = r.int(1, 9);
      const c = r.pick(COUNTERS);
      const ask = r.int(0, 1) === 0 ? 'How many more dots make 10?' : 'How many more dots fill the ten-frame?';
      return {
        type: 'multiple_choice',
        prompt: `${ask} ${tenFrame(c.e, n)}`,
        correct: String(10 - n),
        wrong: wrongs(r, 10 - n, [n], 0, 10),
        explanation: `${n} and ${10 - n} make 10: ${n} + ${10 - n} = 10. There ${10 - n === 1 ? 'is 1 empty box' : `are ${10 - n} empty boxes`}.`,
        hint: 'Count the empty boxes in the ten-frame.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-make-ten',
    id: 'math-K-make-ten.equation',
    standards: ['CCSS.MATH.CONTENT.K.OA.A.4'],
    tags: ['addition', 'make-ten', 'equations'],
    generate(r): FamilyItem {
      const n = r.int(1, 9);
      const b = 10 - n;
      const form = r.int(0, 3);
      const t = r.pick(THINGS);
      const name = r.pick(NAMES);
      const prompt =
        form === 0
          ? `${n} + ? = 10`
          : form === 1
            ? `? + ${n} = 10`
            : form === 2
              ? `10 = ${n} + ?`
              : `${name} has ${n} ${n === 1 ? t.one : t.many}. How many more ${t.many} does ${name} need to have 10? ${group(t.e, n)}`;
      return {
        type: 'multiple_choice',
        prompt,
        correct: String(b),
        wrong: wrongs(r, b, [n, 10 + n], 0, 20),
        explanation: `${n} and ${b} make 10: ${n} + ${b} = 10.`,
        hint: `Start at ${n} and count up to 10.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-teen-numbers',
    id: 'math-K-teen-numbers.count',
    standards: ['CCSS.MATH.CONTENT.K.NBT.A.1'],
    tags: ['teen-numbers', 'place-value'],
    generate(r): FamilyItem {
      const [ten, more] = r.shuffle(COUNTERS).slice(0, 2) as [(typeof COUNTERS)[number], (typeof COUNTERS)[number]];
      const k = r.int(1, 9);
      const reversed = k > 1 ? [k * 10 + 1] : [];
      return {
        type: 'multiple_choice',
        prompt: `How many dots are there? ${tenFrame(ten.e, 10)} ${group(more.e, k)}`,
        correct: String(10 + k),
        wrong: wrongs(r, 10 + k, [k, ...reversed], 0, 99),
        explanation: `The full ten-frame has 10 dots, and there ${k === 1 ? 'is 1 more' : `are ${k} more`}. 10 and ${k} make ${10 + k}: 10 + ${k} = ${10 + k}.`,
        hint: 'A full ten-frame is 10. Count on from 10.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-teen-numbers',
    id: 'math-K-teen-numbers.ten-and-ones',
    standards: ['CCSS.MATH.CONTENT.K.NBT.A.1'],
    tags: ['teen-numbers', 'place-value', 'equations'],
    generate(r): FamilyItem {
      const k = r.int(1, 9);
      const teen = 10 + k;
      const form = r.int(0, 3);
      if (form === 0) {
        return {
          type: 'multiple_choice',
          prompt: `Which is the same as ${teen}?`,
          correct: `10 + ${k}`,
          wrong: [`1 + ${k}`, `10 + ${k + 1}`, `10 + ${k - 1}`],
          explanation: `${teen} is 10 and ${k} more: 10 + ${k} = ${teen}.`,
          hint: `${teen} is a ten and some more. How many more?`,
        };
      }
      if (form === 1) {
        return {
          type: 'multiple_choice',
          prompt: `${teen} = 10 + ?`,
          correct: String(k),
          wrong: wrongs(r, k, [teen, 1], 0, 20),
          explanation: `${teen} is 10 and ${k} more, so ${teen} = 10 + ${k}.`,
          hint: `Start at 10 and count up to ${teen}.`,
        };
      }
      if (form === 2) {
        return {
          type: 'multiple_choice',
          prompt: `10 + ${k} = ?`,
          correct: String(teen),
          wrong: wrongs(r, teen, [k, teen + 1], 0, 20),
          explanation: `10 + ${k} = ${teen}. A ten and ${k} more is ${teen}.`,
          hint: `Start at 10 and count on ${k}.`,
        };
      }
      const t = r.pick(THINGS);
      const name = r.pick(NAMES);
      return {
        type: 'multiple_choice',
        prompt: `${name} has a box of 10 ${t.many} and ${k} more ${k === 1 ? t.one : t.many}. How many ${t.many} does ${name} have?`,
        correct: String(teen),
        wrong: wrongs(r, teen, [k, 10], 0, 20),
        explanation: `10 and ${k} more make ${teen}: 10 + ${k} = ${teen}.`,
        hint: `Start at 10 and count on ${k}.`,
      };
    },
  },
];
