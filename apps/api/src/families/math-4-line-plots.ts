/**
 * math-4-line-plots-fractions: CCSS 4.MD.B.4, built to the item spec in
 * content/specs/math/4/MD.md. A line plot of lengths in eighths of an inch,
 * sent as a figure and drawn by the browser, and problems that add and
 * subtract the lengths it shows. Lengths are written in eighths, as the plot
 * labels them, so every sum and difference has like denominators.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { LinePlotFigure } from './figures.js';
import type { Rng } from './rng.js';

const B4 = 'CCSS.MATH.CONTENT.4.MD.B.4';

const common = {
  version: 1,
  skillId: 'math-4-line-plots-fractions',
  subject: 'math' as const,
  gradeLevel: '4',
  standards: [B4],
};

// What gets measured, with a scale that fits it: insects under an inch,
// longer things between whole inches.
const THINGS: { name: string; from: number }[] = [
  { name: 'insects', from: 0 },
  { name: 'beetles', from: 0 },
  { name: 'seeds', from: 0 },
  { name: 'seashells', from: 1 },
  { name: 'leaves', from: 2 },
  { name: 'feathers', from: 2 },
  { name: 'crayons', from: 2 },
];

/** n eighths of an inch as a line plot labels it: "3/8", "1 5/8", "2". */
export function eighths(n: number): string {
  const whole = Math.floor(n / 8);
  const rest = n % 8;
  if (rest === 0) return String(whole);
  return whole === 0 ? `${rest}/8` : `${whole} ${rest}/8`;
}

const inches = (n: number) => `${eighths(n)} ${n <= 8 ? 'inch' : 'inches'}`;
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** A line plot over one whole inch in eighths, with at least four lengths used and two different counts. */
function plot(r: Rng, from: number, things: string) {
  let counts: number[];
  do {
    // A length of 0 isn't something you can measure.
    counts = Array.from({ length: 9 }, (_, at) => (from === 0 && at === 0) || r.int(0, 2) === 0 ? 0 : r.int(1, 5));
  } while (counts.filter((c) => c > 0).length < 4 || new Set(counts.filter((c) => c > 0)).size < 2);
  const marks = counts.flatMap((count, at) => (count > 0 ? [{ at, count }] : []));
  const length = (at: number) => from * 8 + at;
  const figure: LinePlotFigure = {
    kind: 'line-plot',
    from,
    to: from + 1,
    parts: 8,
    marks,
    description: `A line plot of the lengths of some ${things}, in inches, from ${from} to ${from + 1}, marked in eighths. ${marks.map((m) => `${inches(length(m.at))}: ${many(m.count, 'X')}.`).join(' ')}`,
  };
  return { figure, marks, length };
}

export const linePlotFamilies: ItemFamily[] = [
  {
    ...common,
    id: 'math-4-line-plots-fractions.difference',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['measurement', 'data', 'line-plot', 'fractions', 'subtraction'],
    generate(r): FamilyItem {
      const t = r.pick(THINGS);
      const { figure, marks, length } = plot(r, t.from, t.name);
      const [short, long] = [length(marks[0]!.at), length(marks.at(-1)!.at)];
      const d = long - short;
      // Counting the marks instead of the spaces, miscounting the other way, or the longest alone.
      const wrong = r.shuffle([...new Set([d + 1, d - 1, d + 2, long])].filter((x) => x > 0 && x !== d)).slice(0, 3);
      return {
        type: 'multiple_choice',
        prompt: `The line plot shows the lengths of some ${t.name}. What is the difference in length between the longest and the shortest?`,
        figure,
        correct: inches(d),
        wrong: wrong.map(inches) as [string, string, string],
        explanation: `The longest is ${inches(long)} and the shortest is ${inches(short)}. ${eighths(long)} − ${eighths(short)} = ${eighths(d)}, so the difference is ${inches(d)}.`,
        hint: 'Find the Xs farthest to the right and farthest to the left. Then subtract.',
      };
    },
  },
  {
    ...common,
    id: 'math-4-line-plots-fractions.end-to-end',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['measurement', 'data', 'line-plot', 'fractions', 'addition'],
    generate(r): FamilyItem {
      // Under an inch each, so the sum is of fractions, not mixed numbers.
      const t = r.pick(THINGS.filter((x) => x.from === 0));
      for (;;) {
        const { figure, marks, length } = plot(r, 0, t.name);
        // Two or more of one length under an inch: a whole inch end to end isn't about eighths.
        const stacks = marks.filter((m) => m.count >= 2 && m.at < 8);
        if (stacks.length === 0) continue;
        const m = r.pick(stacks);
        const each = length(m.at);
        const total = each * m.count;
        return {
          type: 'fill_blank',
          prompt: `The line plot shows the lengths of some ${t.name}. If all the ${t.name} that are ${inches(each)} long are put end to end, how many eighths of an inch long is the row?`,
          figure,
          answer: total,
          explanation: `There are ${m.count} Xs above ${eighths(each)}. ${Array.from({ length: m.count }, () => eighths(each)).join(' + ')} = ${total}/8, so the row is ${total} eighths of an inch long.`,
          hint: `Count the Xs above ${eighths(each)}, then add that many eighths.`,
        };
      }
    },
  },
  {
    ...common,
    id: 'math-4-line-plots-fractions.longer-than-half',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['measurement', 'data', 'line-plot', 'fractions'],
    generate(r): FamilyItem {
      const t = r.pick(THINGS);
      const { figure, marks, length } = plot(r, t.from, t.name);
      const half = t.from * 8 + 4;
      const longer = marks.filter((m) => length(m.at) > half);
      const sum = longer.reduce((s, m) => s + m.count, 0);
      const terms = longer.map((m) => m.count);
      return {
        type: 'fill_blank',
        prompt: `The line plot shows the lengths of some ${t.name}. How many of them are longer than ${inches(half)}?`,
        figure,
        answer: sum,
        explanation:
          sum === 0
            ? `No Xs are to the right of ${eighths(half)}, so none are longer: 0.`
            : `Count the Xs to the right of ${eighths(half)}, not the ones on it: ${terms.length > 1 ? `${terms.join(' + ')} = ${sum}` : `there ${sum === 1 ? 'is 1' : `are ${sum}`}`}.`,
        hint: `Find ${eighths(half)} on the scale. Only count the Xs to its right.`,
      };
    },
  },
];
