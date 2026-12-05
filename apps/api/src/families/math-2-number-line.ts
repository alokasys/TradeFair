/**
 * Grade 2 number lines (2.MD.B.6): whole numbers as lengths from 0, and sums
 * and differences as jumps along the line. Drawn on the `number-line` figure
 * with `unit` set, either 0 to 20 with a mark for every 1, or 0 to 100 with
 * a mark for every 10.
 */
import type { NumberLineFigure } from './figures.js';
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { nearby } from './prek.js';

const base = { version: 1, gradeLevel: '2', subject: 'math' as const, dok: 1 as const, difficultyTier: 'medium' as const };
const STANDARD = 'CCSS.MATH.CONTENT.2.MD.B.6';
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];

// Labels sit every 5 on the short line and every 20 on the long one, far enough apart to read on a phone.
const LINES = [
  { wholes: 4, parts: 5, unit: 1 },
  { wholes: 5, parts: 2, unit: 10 },
];
type Line = (typeof LINES)[number];
const marks = (l: Line) => l.wholes * l.parts;
const top = (l: Line) => marks(l) * l.unit;

function line(l: Line, points: { at: number; name: string }[]): NumberLineFigure {
  return {
    kind: 'number-line',
    wholes: l.wholes,
    parts: l.parts,
    unit: l.unit,
    labels: Array.from({ length: l.wholes + 1 }, (_, w) => ({ at: w * l.parts, text: String(w * l.parts * l.unit) })),
    points,
    description: `A number line from 0 to ${top(l)}, with a mark for every ${l.unit} and a number at every ${l.parts * l.unit}. ${points
      .map((p) => `Point ${p.name} is ${p.at} ${p.at === 1 ? 'mark' : 'marks'} after 0.`)
      .join(' ')}`,
  };
}

/** Three wrong numbers: the likely mistakes first, then numbers near the answer. */
function wrongs(r: Rng, answer: number, mistakes: number[], step: number, hi: number): [string, string, string] {
  const out: number[] = [];
  const near = nearby(r, answer / step, 0, hi / step).map((x) => x * step);
  for (const x of [...mistakes, ...near]) if (x !== answer && x >= 0 && x <= hi && !out.includes(x)) out.push(x);
  return out.slice(0, 3).map(String) as [string, string, string];
}

export const numberLineTwoFamilies: ItemFamily[] = [
  {
    ...base,
    skillId: 'math-2-number-line',
    id: 'math-2-number-line.read-point',
    standards: [STANDARD],
    tags: ['number-line', 'measurement'],
    generate(r): FamilyItem {
      const l = r.pick(LINES);
      // A mark with no number under it, so it has to be counted from one.
      const at = r.pick(Array.from({ length: marks(l) }, (_, i) => i).filter((i) => i % l.parts !== 0));
      const name = r.pick(NAMES);
      const value = at * l.unit;
      const below = at - (at % l.parts);
      return {
        type: 'multiple_choice',
        prompt: `What number is at point ${name}?`,
        correct: String(value),
        wrong: wrongs(r, value, [(at + 1) * l.unit, (at - 1) * l.unit, l.unit === 10 ? at : value + l.parts], l.unit, top(l)),
        explanation: `Start at ${below * l.unit} and count on by ${l.unit}s to point ${name}: ${Array.from({ length: at - below }, (_, i) => (below + i + 1) * l.unit).join(', ')}. Point ${name} is at ${value}.`,
        hint: `Each mark is ${l.unit === 1 ? 'one' : 'ten'} more than the one before. Start at a number and count on.`,
        figure: line(l, [{ at, name }]),
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-number-line',
    id: 'math-2-number-line.jump',
    standards: [STANDARD],
    tags: ['number-line', 'addition', 'subtraction'],
    generate(r): FamilyItem {
      const l = r.pick(LINES);
      const n = marks(l);
      const forward = r.int(0, 1) === 0;
      const j = r.int(2, Math.floor(n / 2));
      const at = forward ? r.int(1, n - j) : r.int(j, n - 1);
      const end = forward ? at + j : at - j;
      const name = r.pick(NAMES);
      const [start, jump, land] = [at * l.unit, j * l.unit, end * l.unit];
      const backwards = forward ? (at >= j ? (at - j) * l.unit : land + 2 * l.unit) : (at + j <= n ? (at + j) * l.unit : land - 2 * l.unit);
      return {
        type: 'multiple_choice',
        prompt: `Start at point ${name}. Jump ${forward ? 'forward' : 'back'} ${jump}. What number do you land on?`,
        correct: String(land),
        wrong: wrongs(r, land, [backwards, jump, land + l.unit], l.unit, top(l)),
        explanation: `Point ${name} is at ${start}. ${forward ? `${start} + ${jump} = ${land}` : `${start} − ${jump} = ${land}`}, so you land on ${land}.`,
        hint: `Find the number at point ${name} first. Then count ${forward ? 'on' : 'back'} ${jump}.`,
        figure: line(l, [{ at, name }]),
      };
    },
  },
  {
    ...base,
    skillId: 'math-2-number-line',
    id: 'math-2-number-line.distance',
    standards: [STANDARD],
    tags: ['number-line', 'subtraction'],
    dok: 2,
    generate(r): FamilyItem {
      const l = r.pick(LINES);
      const n = marks(l);
      const a = r.int(1, n - 3);
      const b = r.int(a + 2, n - 1);
      const [p, q] = r.shuffle(NAMES).slice(0, 2) as [string, string];
      const gap = (b - a) * l.unit;
      return {
        type: 'multiple_choice',
        prompt: `How far is it from point ${p} to point ${q}?`,
        correct: String(gap),
        wrong: wrongs(r, gap, [b * l.unit, gap + l.unit, (a + b) * l.unit], l.unit, top(l)),
        explanation: `Point ${p} is at ${a * l.unit} and point ${q} is at ${b * l.unit}. ${b * l.unit} − ${a * l.unit} = ${gap}.`,
        hint: 'Find the number at each point. How far is it from one to the other?',
        figure: line(l, [
          { at: a, name: p },
          { at: b, name: q },
        ]),
      };
    },
  },
];
