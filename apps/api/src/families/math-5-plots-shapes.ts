/**
 * Grade 5 line plots and shape categories, built to the item specs in
 * content/specs/math/5/MD.md and G.md:
 * - math-5-line-plots: CCSS 5.MD.B.2, on the line plot figure, in halves,
 *   fourths or eighths of an inch;
 * - math-5-classify-shapes: CCSS 5.G.B.3 and 5.G.B.4, quadrilaterals only.
 *   Trapezoids are left out, because curricula define them two ways.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { LinePlotFigure } from './figures.js';
import type { Rng } from './rng.js';
import { type Frac, distinct, show, simplest } from './math-5-fractions.js';

const MD2 = 'CCSS.MATH.CONTENT.5.MD.B.2';
const G3 = 'CCSS.MATH.CONTENT.5.G.B.3';
const G4 = 'CCSS.MATH.CONTENT.5.G.B.4';

const plots = { version: 1, skillId: 'math-5-line-plots', subject: 'math' as const, gradeLevel: '5', standards: [MD2] };
const shapes = { version: 1, skillId: 'math-5-classify-shapes', subject: 'math' as const, gradeLevel: '5', standards: [G3, G4] };

const PART_NAMES: Record<number, string> = { 2: 'halves', 4: 'fourths', 8: 'eighths' };
const inches = (f: Frac) => `${show(f)} ${simplest(f)[0] <= simplest(f)[1] ? 'inch' : 'inches'}`;
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** A line plot over one whole inch in halves, fourths or eighths, never at 0, with at least three lengths used. */
function plot(r: Rng, from: number, things: string) {
  const parts = r.pick([2, 4, 4, 8, 8]);
  let counts: number[];
  do {
    counts = Array.from({ length: parts + 1 }, (_, at) => (from === 0 && at === 0) || r.int(0, 2) === 0 ? 0 : r.int(1, 4));
  } while (counts.filter((c) => c > 0).length < Math.min(3, parts));
  const marks = counts.flatMap((count, at) => (count > 0 ? [{ at, count }] : []));
  /** A mark's length in inches, as a fraction over `parts`. */
  const length = (at: number): Frac => [from * parts + at, parts];
  const figure: LinePlotFigure = {
    kind: 'line-plot',
    from,
    to: from + 1,
    parts,
    marks,
    description: `A line plot of ${things}, in inches, from ${from} to ${from + 1}, marked in ${PART_NAMES[parts]}. ${marks.map((m) => `${show(length(m.at))} ${simplest(length(m.at))[0] <= simplest(length(m.at))[1] ? 'inch' : 'inches'}: ${many(m.count, 'X')}.`).join(' ')}`,
  };
  const count = marks.reduce((sum, m) => sum + m.count, 0);
  // The total, in parts of an inch: each length times how many have it.
  const total = marks.reduce((sum, m) => sum + m.count * (from * parts + m.at), 0);
  return { figure, marks, parts, length, count, total };
}

const THINGS: { name: string; from: number; asked: string }[] = [
  { name: 'the lengths of some pencil stubs', from: 1, asked: 'pencil stubs' },
  { name: 'the lengths of some ribbon scraps', from: 0, asked: 'ribbon scraps' },
  { name: 'the lengths of some leaves', from: 2, asked: 'leaves' },
  { name: 'the lengths of some crayons', from: 2, asked: 'crayons' },
];

/** Which category contains which, read downwards: every square is a rectangle and a rhombus. */
const PARENTS: Record<string, string[]> = {
  quadrilateral: [],
  parallelogram: ['quadrilateral'],
  rectangle: ['parallelogram'],
  rhombus: ['parallelogram'],
  square: ['rectangle', 'rhombus'],
};
const SHAPES = Object.keys(PARENTS);
const ancestors = (s: string): string[] => PARENTS[s]!.flatMap((p) => [p, ...ancestors(p)]);
const isA = (a: string, b: string) => a !== b && ancestors(a).includes(b);
const an = (s: string) => (/^[aeiou]/.test(s) ? `an ${s}` : `a ${s}`);
const An = (s: string) => `${an(s)[0]!.toUpperCase()}${an(s).slice(1)}`;
const plural = (s: string) => (s.endsWith('s') ? `${s}es` : `${s}s`);

/** What a category adds to the one above it. */
const OWN: Record<string, string[]> = {
  quadrilateral: ['four sides', 'four angles'],
  parallelogram: ['two pairs of parallel sides', 'opposite sides of equal length'],
  rectangle: ['four right angles'],
  rhombus: ['four sides of equal length'],
};
/** Everything every shape in a category has: its own attributes and those of every category above it. */
const ATTRIBUTES: Record<string, string[]> = Object.fromEntries(Object.keys(OWN).map((s) => [s, [...OWN[s]!, ...ancestors(s).flatMap((p) => OWN[p]!)]]));
/** What it takes to belong to a category, beyond being a quadrilateral. */
const NEEDS: Record<string, string> = {
  quadrilateral: 'four sides',
  parallelogram: 'two pairs of parallel sides',
  rectangle: 'four right angles',
  rhombus: 'four sides of equal length',
  square: 'four right angles and four sides of equal length',
};

/** Every chain from general to specific: quadrilateral, parallelogram, rectangle, square. */
const CHAINS = [
  ['quadrilateral', 'parallelogram', 'rectangle', 'square'],
  ['quadrilateral', 'parallelogram', 'rhombus', 'square'],
];

export const plotShapeFamilies: ItemFamily[] = [
  {
    ...plots,
    id: 'math-5-line-plots.total',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['measurement', 'data', 'line-plot', 'fractions'],
    generate(r): FamilyItem {
      for (;;) {
        const t = r.pick(THINGS);
        const p = plot(r, t.from, t.name);
        const right: Frac = [p.total, p.parts];
        // Each length once, ignoring how many Xs; the number of Xs; one X too many.
        const eachOnce: Frac = [p.marks.reduce((sum, m) => sum + t.from * p.parts + m.at, 0), p.parts];
        const xs: Frac = [p.count, 1];
        const longest = p.length(p.marks.at(-1)!.at);
        const oneMore: Frac = [p.total + longest[0], p.parts];
        const wrong = [eachOnce, xs, oneMore];
        if (!distinct([right, ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: `The line plot shows ${t.name}. If all the ${t.asked} were laid end to end, how long would they be altogether?`,
          correct: inches(right),
          wrong: wrong.map(inches) as [string, string, string],
          explanation: `Multiply each length by how many Xs it has, then add: ${p.marks.map((m) => `${m.count} × ${show(p.length(m.at))}`).join(' + ')} = ${show(right)}. Altogether they are ${inches(right)} long.`,
          hint: 'Each X is one object. How long is each, and how many are there of each length?',
          figure: p.figure,
        };
      }
    },
  },
  {
    ...plots,
    id: 'math-5-line-plots.share-equally',
    dok: 3,
    difficultyTier: 'hard',
    tags: ['measurement', 'data', 'line-plot', 'fractions', 'division'],
    generate(r): FamilyItem {
      for (;;) {
        const p = plot(r, 0, 'the heights of water in some identical glasses');
        const right: Frac = simplest([p.total, p.parts * p.count]);
        const mode = p.marks.reduce((best, m) => (m.count > best.count ? m : best));
        const ties = p.marks.filter((m) => m.count === mode.count).length;
        const [low, high] = [p.length(p.marks[0]!.at), p.length(p.marks.at(-1)!.at)];
        const middle: Frac = [low[0] + high[0], 2 * p.parts];
        const total: Frac = [p.total, p.parts];
        const wrong = [middle, total, p.length(mode.at)];
        // A share with a denominator a fifth grader works with, not 13/18.
        if (ties > 1 || ![1, 2, 3, 4, 5, 6, 8, 10, 12].includes(right[1]) || !distinct([right, ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: `The line plot shows how high the water is in ${p.count} identical glasses. If the water were poured so that every glass held the same amount, how high would the water be in each glass?`,
          correct: inches(right),
          wrong: wrong.map(inches) as [string, string, string],
          explanation: `First find all the water: ${p.marks.map((m) => `${m.count} × ${show(p.length(m.at))}`).join(' + ')} = ${show(total)} inches. Then share it among the ${p.count} glasses: ${show(total)} ÷ ${p.count} = ${show(right)}. Each glass would hold ${inches(right)} of water.`,
          hint: 'Find how much water there is in all the glasses together first. Then share it equally.',
          figure: p.figure,
        };
      }
    },
  },
  {
    ...plots,
    id: 'math-5-line-plots.one-length',
    dok: 2,
    difficultyTier: 'easy',
    tags: ['measurement', 'data', 'line-plot', 'fractions', 'multiplication'],
    generate(r): FamilyItem {
      for (;;) {
        const t = r.pick(THINGS);
        const p = plot(r, t.from, t.name);
        const m = r.pick(p.marks.filter((x) => x.count > 1));
        if (!m) continue;
        const each = p.length(m.at);
        const right: Frac = [each[0] * m.count, each[1]];
        // The length alone, the count alone, or the count added to the length.
        const wrong: Frac[] = [each, [m.count, 1], [each[0] + m.count * each[1], each[1]]];
        if (!distinct([right, ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: `The line plot shows ${t.name}. What is the total length of the ${t.asked} that are ${inches(each)} long?`,
          correct: inches(right),
          wrong: wrong.map(inches) as [string, string, string],
          explanation: `There are ${many(m.count, 'X')} above ${show(each)}, so ${m.count} of them are ${inches(each)} long. ${m.count} × ${show(each)} = ${show(right)}, so together they are ${inches(right)} long.`,
          hint: `How many Xs are above ${show(each)}?`,
          figure: p.figure,
        };
      }
    },
  },
  {
    ...shapes,
    id: 'math-5-classify-shapes.which-is-true',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['geometry', 'quadrilaterals', 'classify'],
    generate(r): FamilyItem {
      const pairs = SHAPES.flatMap((a) => SHAPES.filter((b) => a !== b && (isA(a, b) || isA(b, a) || (a === 'rectangle' && b === 'rhombus') || (a === 'rhombus' && b === 'rectangle'))).map((b) => [a, b] as const));
      const yes = pairs.filter(([a, b]) => isA(a, b));
      const no = pairs.filter(([a, b]) => !isA(a, b));
      const askTrue = r.int(0, 1) === 0;
      const say = ([a, b]: readonly [string, string]) => `Every ${a} is ${an(b)}.`;
      let right: readonly [string, string];
      let wrong: (readonly [string, string])[];
      // No answer that is the longest by far, which the answer-cue check flags.
      for (;;) {
        [right, wrong] = askTrue ? [r.pick(yes), r.shuffle(no).slice(0, 3)] : [r.pick(no), r.shuffle(yes).slice(0, 3)];
        const longest = Math.max(...wrong.map((w) => say(w).length));
        if (!(say(right).length >= 1.25 * longest && say(right).length - longest >= 8)) break;
      }
      const [a, b] = right;
      return {
        type: 'multiple_choice',
        prompt: `Which statement is ${askTrue ? 'true' : 'false'}?`,
        correct: say(right),
        wrong: wrong.map(say) as [string, string, string],
        explanation: askTrue
          ? `${An(b)} needs ${NEEDS[b]}, and every ${a} has ${b === 'square' ? 'both' : 'them'}. So every ${a} is ${an(b)}.`
          : `Not every ${a} is ${an(b)}. ${An(b)} needs ${NEEDS[b]}, and some ${plural(a)} don't have ${b === 'square' ? 'both' : 'them'}.`,
        hint: 'What does each shape need to have? Does the first shape always have it?',
      };
    },
  },
  {
    ...shapes,
    id: 'math-5-classify-shapes.inherits',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['geometry', 'quadrilaterals', 'attributes'],
    generate(r): FamilyItem {
      const b = r.pick(Object.keys(ATTRIBUTES));
      // "Parallelogram" with "quadrilateral" in one short prompt reads above grade 8.
      const a = r.pick(SHAPES.filter((s) => isA(s, b) && !(s === 'parallelogram' && b === 'quadrilateral')));
      const attr = r.pick(ATTRIBUTES[b]!);
      const prompt =
        r.int(0, 1) === 0
          ? `All ${plural(b)} have ${attr}. Every ${a} is ${an(b)}. Which of these must be true?`
          : `Every ${b} has ${attr}. Each ${a} is also ${an(b)}. So which one of these is true?`;
      return {
        type: 'multiple_choice',
        prompt,
        correct: `Every ${a} has ${attr}.`,
        wrong: [`Some ${plural(a)} have ${attr}, but not all of them.`, `No ${a} has ${attr}.`, `It depends on how big the ${a} is.`] as [string, string, string],
        explanation: `Every ${a} is ${an(b)}, and every ${b} has ${attr}. So every ${a} has ${attr} too: a shape keeps everything that belongs to its bigger category.`,
        hint: `If every ${b} has it, and a ${a} is one kind of ${b}, does a ${a} have it?`,
      };
    },
  },
  {
    ...shapes,
    id: 'math-5-classify-shapes.hierarchy',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['geometry', 'quadrilaterals', 'hierarchy'],
    generate(r): FamilyItem {
      for (;;) {
        const chain = r.pick(CHAINS);
        const start = r.int(0, 1);
        const list = chain.slice(start, start + r.int(3, 4 - start));
        const general = r.int(0, 1) === 0;
        const right = general ? list : [...list].reverse();
        const say = (xs: string[]) => xs.join(', ');
        const wrong = r.shuffle(permutations(list).filter((p) => say(p) !== say(right))).slice(0, 3);
        if (wrong.length < 3) continue;
        return {
          type: 'multiple_choice',
          prompt: `Which list goes from the ${general ? 'most general to the most specific' : 'most specific to the most general'} category?`,
          correct: say(right),
          wrong: wrong.map(say) as [string, string, string],
          explanation: `${list.slice(1).map((s, i) => `Every ${s} is ${an(list[i]!)}`).join('. ')}. So the order is ${say(right)}.`,
          hint: 'Which category includes all of the others? Which is inside all of them?',
        };
      }
    },
  },
];

function permutations(xs: string[]): string[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}
