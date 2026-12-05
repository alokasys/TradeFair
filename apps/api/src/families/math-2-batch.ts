/**
 * Grade 2 (2.NBT.B.6, 2.NBT.B.9, 2.MD.A.2, 2.MD.D.9): adding up to four
 * two-digit numbers, why place-value strategies work, measuring with two
 * different units, and line plots of lengths in whole inches.
 */
import type { LinePlotFigure } from './figures.js';
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { nearby } from './prek.js';

const base = { version: 1, gradeLevel: '2', subject: 'math' as const, dok: 1 as const, difficultyTier: 'medium' as const };
const C = (code: string) => `CCSS.MATH.CONTENT.2.${code}`;
const NAMES = ['Ana', 'Ben', 'Mia', 'Leo', 'Sam', 'Zoe', 'Max', 'Eva', 'Kai', 'Ivy', 'Noah', 'Lily'];
const tensOf = (n: number) => Math.floor(n / 10) * 10;

/** Three wrong numbers: the likely mistakes first, then numbers near the answer. */
function wrongs(r: Rng, answer: number, mistakes: number[], lo: number, hi: number): [string, string, string] {
  const out: number[] = [];
  for (const x of [...mistakes, ...nearby(r, answer, lo, hi)]) if (x !== answer && x >= lo && x <= hi && !out.includes(x)) out.push(x);
  return out.slice(0, 3).map(String) as [string, string, string];
}

/** 3 or 4 two-digit numbers, small enough that the sum stays under 200. */
function addends(r: Rng): number[] {
  const k = r.int(3, 4);
  return Array.from({ length: k }, () => r.int(10, k === 4 ? 49 : 65));
}
/** Adding by place value: the tens, the ones, then both. */
function byPlace(xs: number[]): string {
  const tens = xs.map(tensOf);
  const ones = xs.map((x) => x % 10);
  const t = tens.reduce((a, b) => a + b, 0);
  const o = ones.reduce((a, b) => a + b, 0);
  return `Add the tens: ${tens.join(' + ')} = ${t}. Add the ones: ${ones.join(' + ')} = ${o}. Then ${t} + ${o} = ${t + o}.`;
}

// Units with rough lengths in centimeters; each pair used has a whole-number ratio.
const UNITS = {
  'paper clip': 3,
  crayon: 9,
  pencil: 18,
  cube: 2,
} as const;
type Unit = keyof typeof UNITS;
const PAIRS: [Unit, Unit][] = [
  ['paper clip', 'crayon'],
  ['paper clip', 'pencil'],
  ['crayon', 'pencil'],
  ['cube', 'pencil'],
];
const plural = (u: string) => `${u}s`;
const OBJECTS = ['table', 'rug', 'rope', 'shelf', 'desk', 'bench', 'mat', 'board'];

const MEASURED = [
  { many: 'pencils', from: 3, to: 9 },
  { many: 'crayons', from: 2, to: 6 },
  { many: 'leaves', from: 2, to: 8 },
  { many: 'ribbons', from: 5, to: 12 },
  { many: 'shoes', from: 6, to: 11 },
];
const inches = (n: number) => `${n} ${n === 1 ? 'inch' : 'inches'}`;

/** A line plot in whole inches: 4 or 5 lengths, each with 1 to 5 Xs, one of them clearly the most. */
function plot(r: Rng) {
  const m = r.pick(MEASURED);
  const lengths = r
    .shuffle(Array.from({ length: m.to - m.from + 1 }, (_, i) => m.from + i))
    .slice(0, r.int(4, 5))
    .sort((a, b) => a - b);
  const counts = r.shuffle([1, 2, 3, 4, 5]).slice(0, lengths.length);
  const marks = lengths.map((len, i) => ({ at: len - m.from, count: counts[i]! }));
  const figure: LinePlotFigure = {
    kind: 'line-plot',
    from: m.from,
    to: m.to,
    parts: 1,
    marks,
    description: `A line plot of the lengths of some ${m.many}, in inches, from ${m.from} to ${m.to}, marked in whole inches. ${marks.map((x) => `${inches(x.at + m.from)}: ${x.count} ${x.count === 1 ? 'X' : 'Xs'}.`).join(' ')}`,
  };
  return { m, marks, figure, lengths, countAt: (len: number) => marks.find((x) => x.at === len - m.from)?.count ?? 0 };
}

export const gradeTwoFamilies: ItemFamily[] = [
  {
    ...base,
    skillId: 'math-2-add-four',
    id: 'math-2-add-four.add',
    standards: [C('NBT.B.6')],
    tags: ['addition', 'place-value'],
    generate(r): FamilyItem {
      const xs = addends(r);
      const sum = xs.reduce((a, b) => a + b, 0);
      return {
        type: 'fill_blank',
        prompt: `${xs.join(' + ')} = ?`,
        answer: sum,
        explanation: byPlace(xs),
        hint: 'Add all the tens. Then add all the ones. Then put the two together.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-add-four',
    id: 'math-2-add-four.story',
    standards: [C('NBT.B.6')],
    tags: ['addition', 'place-value', 'word-problems'],
    generate(r): FamilyItem {
      const xs = addends(r);
      const names = r.shuffle(NAMES).slice(0, xs.length);
      const thing = r.pick(['apples', 'shells', 'stickers', 'cans', 'beads']);
      const sum = xs.reduce((a, b) => a + b, 0);
      const ones = xs.reduce((a, b) => a + (b % 10), 0);
      const tens = sum - ones;
      // Losing the tens made in the ones; leaving one person out; ten off.
      const lostTen = ones >= 10 ? tens + (ones % 10) : sum + 10;
      return {
        type: 'multiple_choice',
        prompt: `${names[0]} has ${xs[0]} ${thing}, ${names.slice(1, -1).map((n, i) => `${n} has ${xs[i + 1]}`).join(', ')} and ${names.at(-1)} has ${xs.at(-1)}. How many ${thing} do they have in all?`,
        correct: String(sum),
        wrong: wrongs(r, sum, [lostTen, sum - xs.at(-1)!, sum - 10], 10, 300),
        explanation: byPlace(xs),
        hint: 'Add all the tens. Then add all the ones. Then put the two together.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-explain-strategies',
    id: 'math-2-explain-strategies.tens-and-ones',
    standards: [C('NBT.B.9')],
    tags: ['addition', 'place-value', 'reasoning'],
    dok: 2,
    generate(r): FamilyItem {
      // Ones that make a ten, so the place value matters.
      let a = 0;
      let b = 0;
      do {
        a = r.int(12, 69);
        b = r.int(12, 99 - a);
      } while ((a % 10) + (b % 10) < 10);
      const [A, B, x, y] = [tensOf(a), tensOf(b), a % 10, b % 10];
      const t = A + B;
      const o = x + y;
      const start = `${A} + ${B} = ${t} and ${x} + ${y} = ${o}, so`;
      return {
        type: 'multiple_choice',
        prompt: `Which shows how to add ${a} + ${b} with tens and ones?`,
        correct: `${start} ${t} + ${o} = ${t + o}`,
        wrong: [`${start} ${t} + ${o % 10} = ${t + (o % 10)}`, `${start} ${t} − ${o} = ${t - o}`, `${start} ${t / 10} + ${o} = ${t / 10 + o}`],
        explanation: `Add the tens and the ones apart: ${A} + ${B} = ${t} and ${x} + ${y} = ${o}. The ${o} ones are 1 ten and ${o - 10} ones, so ${t} + ${o} = ${t + o}.`,
        hint: 'Which choice adds every ten and every one, and keeps the ten made by the ones?',
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-explain-strategies',
    id: 'math-2-explain-strategies.why-it-works',
    standards: [C('NBT.B.9')],
    tags: ['addition', 'make-ten', 'reasoning'],
    dok: 3,
    generate(r): FamilyItem {
      const name = r.pick(NAMES);
      let a = 0;
      do a = r.int(14, 79);
      while (a % 10 === 0);
      const k = 10 - (a % 10);
      const b = r.int(k + 10, 99 - a);
      return {
        type: 'multiple_choice',
        prompt: `${name} adds ${a} + ${b}. ${name} thinks ${a} + ${k} = ${a + k}, then ${a + k} + ${b - k} = ${a + b}. Why does this work?`,
        correct: `${name} split ${b} into ${k} and ${b - k}, so all of ${b} was added.`,
        wrong: [`${name} added ${k} extra, so the answer is ${k} too big.`, `${name} took ${k} from ${b}, so the answer is ${k} too small.`, `${name} added the tens and left out the ones.`],
        explanation: `${k} + ${b - k} = ${b}, so adding ${k} and then ${b - k} adds ${b} in all. ${name} just made a ten first: ${a} + ${b} = ${a + b}.`,
        hint: `What do ${k} and ${b - k} add up to?`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-explain-strategies',
    id: 'math-2-explain-strategies.check-subtraction',
    standards: [C('NBT.B.9')],
    tags: ['subtraction', 'addition', 'reasoning'],
    dok: 2,
    generate(r): FamilyItem {
      const name = r.pick(NAMES);
      const c = r.int(30, 99);
      const b = r.int(10, c - 10);
      const d = c - b;
      return {
        type: 'multiple_choice',
        prompt: `${name} says ${c} − ${b} = ${d}. Which addition checks the answer?`,
        correct: `${d} + ${b} = ${c}`,
        // Adding the wrong pair: none of these comes back to the start.
        wrong: [...new Set([`${c} + ${b} = ${c + b}`, `${d} + ${c} = ${d + c}`, `${d} + ${d} = ${2 * d}`, `${b} + ${b} = ${2 * b}`, `${d} + ${b + 10} = ${c + 10}`])]
          .filter((f) => !f.endsWith(`= ${c}`))
          .slice(0, 3) as [string, string, string],
        explanation: `Adding back what was taken away gives the start: ${d} + ${b} = ${c}, so ${c} − ${b} = ${d} is right.`,
        hint: `Add the answer to the number taken away. Do you get ${c}?`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-measure-two-units',
    id: 'math-2-measure-two-units.more-or-fewer',
    standards: [C('MD.A.2')],
    tags: ['measurement', 'units', 'reasoning'],
    dok: 2,
    generate(r): FamilyItem {
      const [short, long] = r.pick(PAIRS);
      const name = r.pick(NAMES);
      const obj = r.pick(OBJECTS);
      const first = r.int(0, 1) === 0 ? short : long;
      const second = first === short ? long : short;
      const ratio = UNITS[long] / UNITS[short];
      const k = r.int(2, 8);
      const n = first === short ? k * ratio : k;
      const longer = second === long;
      return {
        type: 'multiple_choice',
        prompt: `${name} measures a ${obj} with ${plural(first)} and counts ${n}. Then ${name} measures it with ${plural(second)}, which are ${longer ? 'longer' : 'shorter'}. Will ${name} count more or fewer ${plural(second)}?`,
        correct: longer ? `Fewer, because each ${second} is longer.` : `More, because each ${second} is shorter.`,
        wrong: [
          longer ? `More, because each ${second} is longer.` : `Fewer, because each ${second} is shorter.`,
          `The same, because it is the same ${obj}.`,
          longer ? `More, because the ${obj} got longer.` : `Fewer, because the ${obj} got shorter.`,
        ],
        explanation: `The ${obj} stays the same length. ${longer ? `Longer units cover more of it each time, so it takes fewer ${plural(second)}` : `Shorter units cover less of it each time, so it takes more ${plural(second)}`} than ${n} ${plural(first)}.`,
        hint: 'Does a longer unit fit more times, or fewer times, along the same thing?',
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-measure-two-units',
    id: 'math-2-measure-two-units.which-unit',
    standards: [C('MD.A.2')],
    tags: ['measurement', 'units', 'reasoning'],
    dok: 2,
    generate(r): FamilyItem {
      const [short, long] = r.pick(PAIRS);
      const obj = r.pick(OBJECTS);
      const k = r.int(2, 8);
      const n = k * (UNITS[long] / UNITS[short]);
      const [u1, n1, u2, n2] = r.int(0, 1) === 0 ? [short, n, long, k] : [long, k, short, n];
      return {
        type: 'multiple_choice',
        prompt: `A ${obj} is ${n1} ${plural(u1)} long. It is also ${n2} ${plural(u2)} long. Which unit is longer?`,
        correct: `a ${long}`,
        wrong: [`a ${short}`, 'They are the same length.', 'You need a ruler to tell.'],
        explanation: `It takes fewer ${plural(long)} (${k}) than ${plural(short)} (${n}) to cover the same ${obj}, so each ${long} is longer.`,
        hint: 'Which unit fits fewer times along the same thing?',
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-line-plots',
    id: 'math-2-line-plots.how-many-at',
    standards: [C('MD.D.9')],
    tags: ['data', 'line-plots', 'measurement'],
    generate(r): FamilyItem {
      const p = plot(r);
      const len = r.pick(p.lengths);
      const n = p.countAt(len);
      return {
        type: 'multiple_choice',
        prompt: `The line plot shows the lengths of some ${p.m.many}. How many ${p.m.many} are ${inches(len)} long?`,
        correct: String(n),
        wrong: wrongs(r, n, [p.countAt(len + 1), p.countAt(len - 1)].filter((x) => x > 0), 0, 9),
        explanation: `Count the Xs above ${len}: there ${n === 1 ? 'is 1 X' : `are ${n} Xs`}, so ${n} of the ${p.m.many} ${n === 1 ? 'is' : 'are'} ${inches(len)} long.`,
        hint: `Find ${len} on the line. Count the Xs above it.`,
        figure: p.figure,
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-line-plots',
    id: 'math-2-line-plots.total',
    standards: [C('MD.D.9')],
    tags: ['data', 'line-plots', 'measurement'],
    generate(r): FamilyItem {
      const p = plot(r);
      const total = p.marks.reduce((s, x) => s + x.count, 0);
      return {
        type: 'multiple_choice',
        prompt: `The line plot shows the lengths of some ${p.m.many}. How many ${p.m.many} were measured in all?`,
        correct: String(total),
        wrong: wrongs(r, total, [p.marks.length, total - p.marks[0]!.count, total + 1], 1, 30),
        explanation: `Each X is one of the ${p.m.many}. Add the Xs: ${p.marks.map((x) => x.count).join(' + ')} = ${total}.`,
        hint: 'Each X stands for one thing that was measured. Count every X.',
        figure: p.figure,
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-line-plots',
    id: 'math-2-line-plots.most-common',
    standards: [C('MD.D.9')],
    tags: ['data', 'line-plots', 'measurement'],
    generate(r): FamilyItem {
      const p = plot(r);
      const top = p.marks.reduce((a, b) => (b.count > a.count ? b : a));
      const len = top.at + p.m.from;
      const others = r.shuffle(p.marks.filter((x) => x !== top)).slice(0, 3);
      return {
        type: 'multiple_choice',
        prompt: `The line plot shows the lengths of some ${p.m.many}. Which length did the most ${p.m.many} have?`,
        correct: inches(len),
        wrong: others.map((x) => inches(x.at + p.m.from)) as [string, string, string],
        explanation: `The tallest stack of Xs is above ${len}, with ${top.count} Xs. So ${inches(len)} is the most common length.`,
        hint: 'Look for the tallest stack of Xs.',
        figure: p.figure,
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-line-plots',
    id: 'math-2-line-plots.how-many-more',
    standards: [C('MD.D.9')],
    tags: ['data', 'line-plots', 'measurement', 'subtraction'],
    dok: 2,
    generate(r): FamilyItem {
      const p = plot(r);
      const [a, b] = r.shuffle(p.marks).slice(0, 2).sort((x, y) => y.count - x.count) as [{ at: number; count: number }, { at: number; count: number }];
      const diff = a.count - b.count;
      const [la, lb] = [a.at + p.m.from, b.at + p.m.from];
      return {
        type: 'multiple_choice',
        prompt: `The line plot shows the lengths of some ${p.m.many}. How many more ${p.m.many} are ${inches(la)} long than ${inches(lb)} long?`,
        correct: String(diff),
        wrong: wrongs(r, diff, [a.count + b.count, a.count, b.count], 0, 10),
        explanation: `There are ${a.count} Xs above ${la} and ${b.count} above ${lb}. ${a.count} − ${b.count} = ${diff}.`,
        hint: 'Count the Xs above each length. Then find the difference.',
        figure: p.figure,
      };
    },
  },
];
