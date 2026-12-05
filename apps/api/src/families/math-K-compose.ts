/**
 * Kindergarten composing shapes (K.G.B.6): small shapes joined with full
 * sides touching make a bigger one. The figure draws the parts together on
 * one grid (a `polygons` figure with `together`), each part shaded so the
 * lines between them show.
 */
import type { PolygonsFigure } from './figures.js';
import type { FamilyItem, ItemFamily } from './families.js';
import { nearby } from './prek.js';

const base = { version: 1, gradeLevel: 'K', subject: 'math' as const, dok: 1 as const, difficultyTier: 'easy' as const };
export type Pt = [number, number];

// Each composition on whole-number grid points: its parts, what they are, and the whole they make.
const COMPOSITIONS: { part: string; parts: Pt[][]; whole: string; how: string }[] = [
  { part: 'square', whole: 'rectangle', how: 'side by side', parts: [[[0, 0], [2, 0], [2, 2], [0, 2]], [[2, 0], [4, 0], [4, 2], [2, 2]]] },
  { part: 'square', whole: 'rectangle', how: 'in a row', parts: [[[0, 0], [2, 0], [2, 2], [0, 2]], [[2, 0], [4, 0], [4, 2], [2, 2]], [[4, 0], [6, 0], [6, 2], [4, 2]]] },
  { part: 'square', whole: 'square', how: 'in 2 rows of 2', parts: [[[0, 0], [2, 0], [2, 2], [0, 2]], [[2, 0], [4, 0], [4, 2], [2, 2]], [[0, 2], [2, 2], [2, 4], [0, 4]], [[2, 2], [4, 2], [4, 4], [2, 4]]] },
  { part: 'triangle', whole: 'square', how: 'with their longest sides touching', parts: [[[0, 0], [4, 0], [4, 4]], [[0, 0], [4, 4], [0, 4]]] },
  { part: 'triangle', whole: 'square', how: 'with their points in the middle', parts: [[[0, 0], [4, 0], [2, 2]], [[4, 0], [4, 4], [2, 2]], [[4, 4], [0, 4], [2, 2]], [[0, 4], [0, 0], [2, 2]]] },
  { part: 'triangle', whole: 'rectangle', how: 'with their longest sides touching', parts: [[[0, 0], [6, 0], [6, 3]], [[0, 0], [6, 3], [0, 3]]] },
  { part: 'triangle', whole: 'triangle', how: 'back to back', parts: [[[0, 4], [3, 4], [3, 0]], [[3, 4], [6, 4], [3, 0]]] },
  { part: 'shape', whole: 'hexagon', how: 'one on top of the other', parts: [[[0, 2], [2, 0], [4, 0], [6, 2]], [[0, 2], [6, 2], [4, 4], [2, 4]]] },
  { part: 'rectangle', whole: 'square', how: 'one on top of the other', parts: [[[0, 0], [4, 0], [4, 2], [0, 2]], [[0, 2], [4, 2], [4, 4], [0, 4]]] },
  { part: 'rectangle', whole: 'square', how: 'in a stack of 3', parts: [[[0, 0], [6, 0], [6, 2], [0, 2]], [[0, 2], [6, 2], [6, 4], [0, 4]], [[0, 4], [6, 4], [6, 6], [0, 6]]] },
  { part: 'rectangle', whole: 'rectangle', how: 'end to end', parts: [[[0, 0], [3, 0], [3, 2], [0, 2]], [[3, 0], [6, 0], [6, 2], [3, 2]]] },
  { part: 'triangle', whole: 'triangle', how: 'with one in the middle', parts: [[[0, 0], [2, 0], [0, 2]], [[2, 0], [4, 0], [2, 2]], [[0, 2], [2, 2], [0, 4]], [[2, 0], [2, 2], [0, 2]]] },
];
const WHOLES = ['square', 'rectangle', 'triangle', 'hexagon', 'circle'];

/** Turned and flipped copies, so the same parts don't always sit the same way. */
export function turn(parts: Pt[][], how: number): Pt[][] {
  const w = Math.max(...parts.flat().map((p) => p[0]));
  const h = Math.max(...parts.flat().map((p) => p[1]));
  const f = [(p: Pt): Pt => p, (p: Pt): Pt => [w - p[0], p[1]], (p: Pt): Pt => [h - p[1], p[0]], (p: Pt): Pt => [p[1], w - p[0]]][how]!;
  return parts.map((s) => s.map(f));
}

const plural = (part: string, n: number) => (n === 1 ? `1 ${part}` : `${n} ${part}s`);

export function figure(parts: Pt[][], said: string): PolygonsFigure {
  return { kind: 'polygons', together: true, shapes: parts.map((points) => ({ points })), description: said };
}

export const kindergartenComposeFamilies: ItemFamily[] = [
  {
    ...base,
    skillId: 'math-K-compose-shapes',
    id: 'math-K-compose-shapes.what-shape',
    standards: ['CCSS.MATH.CONTENT.K.G.B.6'],
    tags: ['geometry', 'composing'],
    dok: 2,
    generate(r): FamilyItem {
      const c = r.pick(COMPOSITIONS);
      const parts = turn(c.parts, r.int(0, 3));
      // A square is a rectangle too, so the two are never offered together.
      const pool = WHOLES.filter((w) => w !== c.whole && !(c.whole === 'square' && w === 'rectangle') && !(c.whole === 'rectangle' && w === 'square'));
      const n = c.parts.length;
      return {
        type: 'multiple_choice',
        prompt: `${n === 2 ? 'Two' : n === 3 ? 'Three' : 'Four'} ${c.part}s touch side to side. What big shape do they make?`,
        correct: c.whole,
        wrong: r.shuffle(pool).slice(0, 3) as [string, string, string],
        explanation: `Put together ${c.how}, the ${plural(c.part === 'shape' ? 'shape' : c.part, n).replace(/^\d+ /, '')} make ${c.whole === 'hexagon' ? 'a hexagon, with 6 sides' : `${/^[aeiou]/.test(c.whole) ? 'an' : 'a'} ${c.whole}`}. Trace around the outside to see it.`,
        hint: 'Trace around the outside of the picture. Count the sides.',
        figure: figure(parts, `${plural(c.part === 'shape' ? 'shape' : c.part, n)} put together ${c.how}, each one shaded.`),
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-compose-shapes',
    id: 'math-K-compose-shapes.how-many',
    standards: ['CCSS.MATH.CONTENT.K.G.B.6'],
    tags: ['geometry', 'composing', 'counting'],
    generate(r): FamilyItem {
      const c = r.pick(COMPOSITIONS.filter((x) => x.part !== 'shape'));
      const parts = turn(c.parts, r.int(0, 3));
      const n = c.parts.length;
      return {
        type: 'multiple_choice',
        prompt: `Look at the shape. How many ${c.part}s are in it?`,
        correct: String(n),
        wrong: nearby(r, n, 1, 6).map(String) as [string, string, string],
        explanation: `Count the shaded parts: ${plural(c.part, n)} make this ${c.whole}.`,
        hint: `Count each ${c.part} once. Look for the lines between them.`,
        // Each part is named, so a screen reader can count them as well.
        figure: figure(parts, `A shape made of ${c.part}s: ${parts.map(() => c.part).join(', ')}.`),
      };
    },
  },
];
