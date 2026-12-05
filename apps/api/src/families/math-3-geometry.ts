/**
 * math-3-quadrilaterals (3.G.A.1) and math-3-partition-shapes (3.G.A.2),
 * built to the item specs in content/specs/math/3/G.md. Shapes are figures
 * drawn by the browser: polygons on a dot grid (the browser marks equal
 * sides and right angles from the coordinates) and rectangles of unit
 * squares split into parts. Wrong options come from the misconceptions the
 * spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { PartitionFigure, PolygonsFigure } from './figures.js';
import type { Rng } from './rng.js';

const G1 = 'CCSS.MATH.CONTENT.3.G.A.1';
const G2 = 'CCSS.MATH.CONTENT.3.G.A.2';

const quad = { version: 1, skillId: 'math-3-quadrilaterals', subject: 'math' as const, gradeLevel: '3', standards: [G1] };
const parts = { version: 1, skillId: 'math-3-partition-shapes', subject: 'math' as const, gradeLevel: '3', standards: [G2] };

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const SHAPE_NAMES = ['P', 'Q', 'R', 'S'];

type Pt = [number, number];
type Kind = 'square' | 'rectangle' | 'rhombus' | 'parallelogram' | 'kite' | 'quadrilateral' | 'triangle';

/** A shape of a kind, with sides and size picked from small whole numbers. */
function makeShape(r: Rng, kind: Kind): Pt[] {
  switch (kind) {
    case 'square': {
      if (r.int(0, 1) === 0) {
        const s = r.int(2, 3);
        return [[0, 0], [s, 0], [s, s], [0, s]];
      }
      // Tilted, so naming by orientation ("a diamond") fails.
      const k = r.int(1, 2);
      return [[k, 0], [2 * k, k], [k, 2 * k], [0, k]];
    }
    case 'rectangle': {
      const w = r.int(2, 4);
      let h = r.int(1, 3);
      while (h === w) h = r.int(1, 3);
      return [[0, 0], [w, 0], [w, h], [0, h]];
    }
    case 'rhombus': {
      // A diamond standing on a corner, never a square, inside a 4-by-4 space.
      const [w, h] = r.pick([[1, 2], [2, 1]]);
      return [[0, h], [w, 0], [2 * w, h], [w, 2 * h]];
    }
    case 'parallelogram': {
      const a = r.int(2, 3);
      const h = r.int(1, 2);
      return [[0, 0], [a, 0], [a + 1, h], [1, h]];
    }
    case 'kite':
      // Two pairs of equal sides and no right angle (a kite with 45° sides would have one).
      return [[0, 1], [2, 0], [4, 1], [2, 4]];
    case 'quadrilateral':
      // Found by search: convex, no two sides the same length, no right
      // angle and no parallel sides (trapezoids are out of scope).
      return r.pick([
        [[0, 2], [4, 1], [4, 3], [3, 4]] as Pt[],
        [[2, 1], [4, 0], [3, 4], [0, 4]] as Pt[],
      ]);
    case 'triangle':
      return r.pick([
        [[0, 0], [3, 0], [1, 2]] as Pt[],
        [[0, 3], [2, 0], [3, 3]] as Pt[],
      ]);
  }
}

const QUAD_NAMES = ['Quadrilateral', 'Rhombus', 'Rectangle', 'Square', 'Triangle'];
const NAMES_FOR: Record<Kind, string[]> = {
  square: ['Quadrilateral', 'Rhombus', 'Rectangle', 'Square'],
  rectangle: ['Quadrilateral', 'Rectangle'],
  rhombus: ['Quadrilateral', 'Rhombus'],
  parallelogram: ['Quadrilateral'],
  kite: ['Quadrilateral'],
  quadrilateral: ['Quadrilateral'],
  triangle: ['Triangle'],
};
const ATTRIBUTES: Record<Kind, string> = {
  square: '4 sides, all the same length, and 4 right angles',
  rectangle: '4 sides and 4 right angles, but its sides are not all the same length',
  rhombus: '4 sides, all the same length, but no right angles',
  parallelogram: '4 sides, but they are not all the same length and it has no right angles',
  kite: '4 sides, but they are not all the same length and it has no right angles',
  quadrilateral: '4 sides, but they are not all the same length and it has no right angles',
  triangle: '3 sides',
};

/** Turned a quarter turn 0–3 times and maybe flipped, so a shape's name never depends on how it sits. */
function orient(r: Rng, pts: Pt[]): Pt[] {
  const turns = r.int(0, 3);
  const flip = r.int(0, 1) === 1;
  const moved = pts.map(([x, y]) => {
    let [a, b] = flip ? [-x, y] : [x, y];
    for (let t = 0; t < turns; t++) [a, b] = [-b, a];
    return [a, b] as Pt;
  });
  const minX = Math.min(...moved.map((p) => p[0]));
  const minY = Math.min(...moved.map((p) => p[1]));
  return moved.map(([a, b]) => [a - minX, b - minY] as Pt);
}

const describe = (kind: Kind, name?: string) => `${name ? `Shape ${name}` : 'The shape'} has ${ATTRIBUTES[kind]}.`;

function single(r: Rng, kind: Kind): PolygonsFigure {
  const pts = orient(r, makeShape(r, kind));
  return { kind: 'polygons', shapes: [{ points: pts }], description: `A shape on a dot grid. ${describe(kind)} Equal sides have the same tick marks, and right angles have a small square.` };
}

// ── Partitions ───────────────────────────────────────────────────────────

type Part = { cols: number; rows: number; parts: number[] };

/** n equal strips, side by side or stacked. */
function strips(r: Rng, n: number): Part {
  const k = n <= 4 ? r.int(1, 2) : 1;
  const across = r.int(0, 1) === 0;
  const cols = across ? n * k : r.int(2, 3);
  const rows = across ? r.int(2, 3) : n * k;
  const cells = Array.from({ length: cols * rows }, (_, i) => (across ? Math.floor((i % cols) / k) : Math.floor(Math.floor(i / cols) / k)));
  return { cols, rows, parts: cells };
}

/** n equal parts as a grid of blocks: 2×2 for fourths, 2×3 for sixths, 2×4 for eighths. */
function blocks(n: 4 | 6 | 8): Part {
  const [bc, br] = n === 4 ? [2, 2] : n === 6 ? [3, 2] : [4, 2];
  const cols = bc * 2;
  const rows = br * 2;
  const cells = Array.from({ length: cols * rows }, (_, i) => Math.floor(Math.floor(i / cols) / 2) * bc + Math.floor((i % cols) / 2));
  return { cols, rows, parts: cells };
}

/** n parts that are not all the same size: strips of uneven widths. */
function unequal(r: Rng, n: number): Part {
  const widths = n === 2 ? r.pick([[1, 3], [3, 1], [1, 2], [2, 1]]) : n === 3 ? r.pick([[1, 1, 2], [2, 1, 1], [1, 2, 1]]) : r.pick([[1, 1, 1, 2], [2, 1, 1, 1], [1, 2, 1, 1]]);
  const cols = widths.reduce((s, w) => s + w, 0);
  const rows = r.int(2, 3);
  const owner: number[] = widths.flatMap((w, p) => Array.from({ length: w }, () => p));
  return { cols, rows, parts: Array.from({ length: cols * rows }, (_, i) => owner[i % cols]!) };
}

// Halves with the same area but different shapes, as cell maps (row by row).
const EQUAL_NOT_SAME: Part[] = [
  { cols: 4, rows: 3, parts: [0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1] },
  { cols: 4, rows: 3, parts: [0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 1] },
  { cols: 4, rows: 4, parts: [0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1] },
  { cols: 3, rows: 4, parts: [0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1] },
];

/** Flip a cell map left–right and/or top–bottom, for variety. */
function flipped(r: Rng, p: Part): Part {
  const lr = r.int(0, 1) === 1;
  const tb = r.int(0, 1) === 1;
  const at = (i: number) => {
    const row = Math.floor(i / p.cols);
    const col = i % p.cols;
    return p.parts[(tb ? p.rows - 1 - row : row) * p.cols + (lr ? p.cols - 1 - col : col)]!;
  };
  return { ...p, parts: p.parts.map((_, i) => at(i)) };
}

const counts = (p: Part) => {
  const n = Math.max(...p.parts) + 1;
  return Array.from({ length: n }, (_, k) => p.parts.filter((x) => x === k).length);
};
const sizesText = (p: Part) => {
  const c = counts(p);
  return `${c.length} parts of ${c.slice(0, -1).join(', ')}${c.length > 2 ? ',' : ''} and ${c[c.length - 1]} squares`;
};

const FRACTION_NAMES: Record<number, string> = { 2: 'halves', 3: 'thirds', 4: 'fourths', 6: 'sixths', 8: 'eighths' };

export const geometryFamilies: ItemFamily[] = [
  {
    ...quad,
    id: 'math-3-quadrilaterals.names',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['geometry', 'quadrilaterals'],
    generate(r): FamilyItem {
      const kind = r.pick<Kind>(['square', 'square', 'rectangle', 'rhombus', 'parallelogram', 'kite', 'quadrilateral', 'triangle']);
      const fits = NAMES_FOR[kind];
      const why =
        kind === 'triangle'
          ? 'It has 3 sides, so it is a triangle, not a quadrilateral.'
          : `It has ${ATTRIBUTES[kind]}. ${fits.length === 1 ? 'So it is a quadrilateral, but not a rhombus, a rectangle or a square.' : `So it is ${fits.map((n) => `a ${n.toLowerCase()}`).join(', ').replace(/, ([^,]+)$/, ' and $1')}.`}`;
      return {
        type: 'multi_select',
        prompt: 'Which names fit this shape? Select all that apply.',
        figure: single(r, kind),
        correct: fits,
        wrong: QUAD_NAMES.filter((n) => !fits.includes(n)),
        explanation: why,
        hint: 'Count the sides. Are they all the same length? Are the corners right angles?',
      };
    },
  },
  {
    ...quad,
    id: 'math-3-quadrilaterals.statement',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['geometry', 'quadrilaterals'],
    generate(r): FamilyItem {
      const kind = r.pick<Kind>(['square', 'rectangle', 'rhombus']);
      const both = 'It is a rectangle and a rhombus.';
      const rectOnly = 'It is a rectangle but not a rhombus.';
      const rhombOnly = 'It is a rhombus but not a rectangle.';
      const notQuad = 'It is not a quadrilateral.';
      const square = 'It is a square.';
      const [correct, wrong] =
        kind === 'square' ? [both, [rectOnly, rhombOnly, notQuad]] : kind === 'rectangle' ? [rectOnly, [square, both, notQuad]] : [rhombOnly, [square, both, notQuad]];
      return {
        type: 'multiple_choice',
        prompt: 'Which statement about this shape is true?',
        figure: single(r, kind),
        correct,
        wrong: wrong as [string, string, string],
        explanation: `It has ${ATTRIBUTES[kind]}. ${kind === 'square' ? 'Right angles make it a rectangle, and equal sides make it a rhombus.' : kind === 'rectangle' ? 'Right angles make it a rectangle, but a rhombus needs 4 equal sides.' : 'Equal sides make it a rhombus, but a rectangle needs 4 right angles.'} With 4 sides it is a quadrilateral.`,
        hint: 'Check the tick marks for equal sides and the small squares for right angles.',
      };
    },
  },
  {
    ...quad,
    id: 'math-3-quadrilaterals.none-of-these',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['geometry', 'quadrilaterals'],
    generate(r): FamilyItem {
      const odd = r.pick<Kind>(['parallelogram', 'kite', 'quadrilateral']);
      const others = r.shuffle<Kind>(['square', 'rectangle', 'rhombus']);
      const names = r.shuffle(SHAPE_NAMES);
      const kinds = r.shuffle([odd, ...others]);
      const figure: PolygonsFigure = {
        kind: 'polygons',
        shapes: kinds.map((k, i) => ({ name: names[i]!, points: orient(r, makeShape(r, k)) })),
        description: `Four shapes on a dot grid. ${kinds.map((k, i) => describe(k, names[i])).join(' ')}`,
      };
      const target = names[kinds.indexOf(odd)]!;
      return {
        type: 'multiple_choice',
        // Two short sentences: as one, it read at grade 7.6.
        prompt: 'All four shapes are quadrilaterals. Which one is not a square, a rectangle or a rhombus?',
        figure,
        correct: `Shape ${target}`,
        wrong: names.filter((n) => n !== target).map((n) => `Shape ${n}`) as [string, string, string],
        explanation: `Shape ${target} has ${ATTRIBUTES[odd]}, so it is a quadrilateral but none of the special kinds. The others are a square, a rectangle and a rhombus.`,
        hint: 'Every shape here has 4 sides. Which one has no right angles and sides that are not all the same?',
      };
    },
  },
  {
    ...parts,
    id: 'math-3-partition-shapes.which-split',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['geometry', 'fractions', 'partition'],
    generate(r): FamilyItem {
      const n = r.pick([2, 3, 4, 6]);
      const right: Part = n === 4 && r.int(0, 1) === 0 ? blocks(4) : n === 6 && r.int(0, 1) === 0 ? blocks(6) : strips(r, n);
      // The same number of parts but uneven, and even parts of the wrong number.
      const decoys: Part[] = [unequal(r, n <= 4 ? n : 4), strips(r, n === 2 ? 3 : n - 1), strips(r, n === 6 ? 4 : n + 1)];
      const names = r.shuffle(SHAPE_NAMES);
      const all = r.shuffle([right, ...decoys]);
      const figure: PartitionFigure = {
        kind: 'partition',
        shapes: all.map((p, i) => ({ name: names[i]!, ...p })),
        description: `Four rectangles made of small squares. ${all.map((p, i) => `Shape ${names[i]} is split into ${sizesText(p)}.`).join(' ')}`,
      };
      const target = names[all.indexOf(right)]!;
      return {
        type: 'multiple_choice',
        prompt: `Which shape is split into ${FRACTION_NAMES[n]}?`,
        figure,
        correct: `Shape ${target}`,
        wrong: names.filter((x) => x !== target).map((x) => `Shape ${x}`) as [string, string, string],
        explanation: `${FRACTION_NAMES[n]![0]!.toUpperCase()}${FRACTION_NAMES[n]!.slice(1)} are ${n} parts with the same area. Shape ${target} is split into ${n} parts that each cover the same number of squares.`,
        hint: 'Count the parts, then count the squares in each part. Are they all the same?',
      };
    },
  },
  {
    ...parts,
    id: 'math-3-partition-shapes.unit-fraction',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['geometry', 'fractions', 'partition'],
    generate(r): FamilyItem {
      const n = r.pick([3, 4, 6, 8]);
      const p = strips(r, n);
      const shaded = r.int(0, n - 1);
      return {
        type: 'multiple_choice',
        prompt: 'The rectangle is split into equal parts. What fraction of it is shaded?',
        figure: {
          kind: 'partition',
          shapes: [{ ...p, shaded }],
          description: `A rectangle made of small squares, split into ${sizesText(p)}. One part is shaded.`,
        },
        correct: `1/${n}`,
        // The number of parts on top, the dividing lines counted, and the whole.
        wrong: [`${n}/1`, `1/${n - 1}`, `${n}/${n}`],
        explanation: `The whole is split into ${n} parts with the same area, so one part is 1/${n} of the whole. There are ${n - 1} lines, but ${n} parts: count the parts.`,
        hint: 'How many equal parts make the whole rectangle?',
      };
    },
  },
  {
    ...parts,
    id: 'math-3-partition-shapes.halves-check',
    dok: 3,
    difficultyTier: 'hard',
    tags: ['geometry', 'fractions', 'partition', 'reasoning'],
    generate(r): FamilyItem {
      const equal = r.int(0, 1) === 0;
      const p = equal ? flipped(r, r.pick(EQUAL_NOT_SAME)) : unequal(r, 2);
      const [a, b] = counts(p) as [number, number];
      const name = r.pick(NAMES);
      const yes = `Yes. Both parts cover ${a} squares.`;
      const sameShape = 'No. Halves must be the same shape.';
      const bigger = 'No. One part covers more squares.';
      const twoParts = 'Yes. It is split into 2 parts.';
      const sameCount = equal ? null : `Yes. Both parts cover ${Math.min(a, b)} squares.`;
      const correct = equal ? yes : bigger;
      const wrong = (equal ? [sameShape, bigger, twoParts] : [sameShape, twoParts, sameCount!]) as [string, string, string];
      return {
        type: 'multiple_choice',
        prompt: `${name} says this rectangle is split into halves. Is ${name} right?`,
        figure: { kind: 'partition', shapes: [p], description: `A rectangle made of small squares, split into ${sizesText(p)}.` },
        correct,
        wrong,
        explanation: equal
          ? `Halves are 2 parts with the same area. Both parts cover ${a} squares, so they are halves, even though they are different shapes.`
          : `Halves are 2 parts with the same area. One part covers ${Math.max(a, b)} squares and the other ${Math.min(a, b)}, so they are not halves.`,
        hint: 'Count the squares in each part. Do halves have to be the same shape, or the same size?',
      };
    },
  },
];
