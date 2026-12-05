/**
 * Grade 6 coordinate plane and volume, built to the item specs in
 * content/specs/math/6/NS.md and G.md:
 * - math-6-coordinate-plane: CCSS 6.NS.C.8, points in all four quadrants and
 *   distances between points that share a coordinate;
 * - math-6-polygons-coordinates: CCSS 6.G.A.3, polygons from the coordinates
 *   of their corners, side lengths, perimeters and areas;
 * - math-6-volume-fractions: CCSS 6.G.A.2, boxes with fractional edges.
 * The plane runs from −8 to 8 on each axis. Wrong options come from the
 * misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { CoordinateGridFigure } from './figures.js';
import type { Rng } from './rng.js';
import { gridFigure, signed } from './math-5-coordinate-grid.js';
import { type Frac, gcd, show } from './math-5-fractions.js';

const NS8 = 'CCSS.MATH.CONTENT.6.NS.C.8';
const G2 = 'CCSS.MATH.CONTENT.6.G.A.2';
const G3 = 'CCSS.MATH.CONTENT.6.G.A.3';

const plane = { version: 1, skillId: 'math-6-coordinate-plane', subject: 'math' as const, gradeLevel: '6', standards: [NS8] };
const polygons = { version: 1, skillId: 'math-6-polygons-coordinates', subject: 'math' as const, gradeLevel: '6', standards: [G3] };
const volume = { version: 1, skillId: 'math-6-volume-fractions', subject: 'math' as const, gradeLevel: '6', standards: [G2] };

type Point = CoordinateGridFigure['points'][number];
export const FOUR = { from: -8, top: 8, step: 1 };
// Not A to D, which letter the choices, nor O, X or Y, which name the origin and the axes.
const LETTERS = ['P', 'Q', 'R', 'S', 'T', 'W'];
const pair = (x: number, y: number) => `(${signed(x)}, ${signed(y)})`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const grid = (points: Point[], polygon = false) => gridFigure('A coordinate plane.', FOUR, FOUR, points, polygon);

/**
 * Readable on the drawing: inside the edges, where letters would meet the axis
 * names; off the numbers, which sit just left of the y-axis and just below the
 * x-axis at every other gridline; and no letter touching a point one square
 * across and one square up, where it is drawn.
 */
const numbered = (v: number) => v !== 0 && v % 2 === 0;
export const readable = (points: Point[]) =>
  points.every(
    (p) =>
      Math.abs(p.x) <= 7 &&
      Math.abs(p.y) <= 7 &&
      !(p.x === -1 && (numbered(p.y) || p.y === -1)) &&
      !(p.y === -1 && numbered(p.x)) &&
      (!p.name || !points.some((q) => q.x - p.x === 1 && q.y - p.y === 1))
  );
const named = (r: Rng, points: { x: number; y: number }[]): Point[] => {
  const letters = r.shuffle(LETTERS);
  return points.map((p, i) => ({ ...p, name: letters[i]! }));
};
const nonZero = (r: Rng, lo: number, hi: number) => {
  for (;;) {
    const n = r.int(lo, hi);
    if (n !== 0) return n;
  }
};
const distinctPairs = (points: { x: number; y: number }[]) => new Set(points.map((p) => `${p.x},${p.y}`)).size === points.length;

/** How far a coordinate is from 0, said for the axis it runs along. */
const fromAxis = (v: number, vertical: boolean) =>
  v === 0 ? `on the ${vertical ? 'x' : 'y'}-axis` : `${plural(Math.abs(v), 'unit')} ${vertical ? (v > 0 ? 'above' : 'below') : v > 0 ? 'right of' : 'left of'} the ${vertical ? 'x' : 'y'}-axis`;

/** The distance between a and b along one line, explained with absolute values. */
function along(a: number, b: number, vertical: boolean, names: [string, string]): string {
  const d = Math.abs(a - b);
  const [p, q] = names;
  if (a === 0 || b === 0 || Math.sign(a) !== Math.sign(b)) {
    return `Point ${p} is ${fromAxis(a, vertical)}, and point ${q} is ${fromAxis(b, vertical)}. ${a === 0 || b === 0 ? `So the distance is ${d}` : `They are on opposite sides, so add the distances: |${signed(a)}| + |${signed(b)}| = ${Math.abs(a)} + ${Math.abs(b)} = ${d}`}.`;
  }
  return `Point ${p} is ${fromAxis(a, vertical)}, and point ${q} is ${fromAxis(b, vertical)}. They are on the same side, so subtract: ${Math.max(Math.abs(a), Math.abs(b))} − ${Math.min(Math.abs(a), Math.abs(b))} = ${d}.`;
}

const PLACES: { text: (p: string, q: string) => string; unit: string; vertical?: boolean }[] = [
  { text: (p, q) => `On a map of a town, each square is 1 block. Point ${p} is the library and point ${q} is the school. How many blocks apart are they?`, unit: 'block' },
  { text: (p, q) => `On a map of a park, each square is 1 meter. Point ${p} is a bench and point ${q} is a fountain. How many meters apart are they?`, unit: 'meter' },
  { text: (p, q) => `The x-axis is the surface of a lake, and each square is 1 meter. Point ${p} is a diver and point ${q} is a bird. How many meters apart are they?`, unit: 'meter', vertical: true },
  { text: (p, q) => `The x-axis is ground level in a building, and each square is 1 floor. An elevator goes from point ${p} to point ${q}. How many floors does it travel?`, unit: 'floor', vertical: true },
];

/** "1/8 cubic inch", "7 1/2 cubic inches". */
const cubic = (f: Frac, unit: [string, string]) => `${show(f)} cubic ${f[0] <= f[1] ? unit[0] : unit[1]}`;
const times = (...fs: Frac[]): Frac => fs.reduce(([a, b], [c, d]) => [a * c, b * d], [1, 1] as Frac);
const add = (...fs: Frac[]): Frac => fs.reduce(([a, b], [c, d]) => [a * d + c * b, b * d], [0, 1] as Frac);
const sameValue = (x: Frac, y: Frac) => x[0] * y[1] === y[0] * x[1];
/** A mixed number or a proper fraction with a denominator of 2 or 4, from 1/4 to 5 3/4 (our choice), or a whole number. */
function edge(r: Rng, whole: boolean): Frac {
  if (whole) return [r.int(2, 6), 1];
  for (;;) {
    const d = r.pick([2, 4]);
    const n = r.int(1, 6 * d - 1);
    if (n % d !== 0 && gcd(n, d) === 1) return [n, d];
  }
}

const UNITS: [string, string, string][] = [
  ['inch', 'inches', 'inch'],
  ['foot', 'feet', 'foot'],
  ['centimeter', 'centimeters', 'centimeter'],
];

const BOXES: { thing: string; unit: [string, string] }[] = [
  { thing: 'A gift box', unit: ['inch', 'inches'] },
  { thing: 'A jewelry box', unit: ['inch', 'inches'] },
  { thing: 'A pencil case', unit: ['inch', 'inches'] },
  { thing: 'A toy chest', unit: ['foot', 'feet'] },
  { thing: 'A planter', unit: ['foot', 'feet'] },
  { thing: 'A shipping crate', unit: ['foot', 'feet'] },
  { thing: 'A tissue box', unit: ['centimeter', 'centimeters'] },
  { thing: 'A tea tin', unit: ['centimeter', 'centimeters'] },
];

export const gradeSixGeometryFamilies: ItemFamily[] = [
  {
    ...plane,
    id: 'math-6-coordinate-plane.read-point',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['coordinate-plane', 'negative-numbers'],
    generate(r): FamilyItem {
      for (;;) {
        const [x, y] = [nonZero(r, -7, 7), nonZero(r, -7, 7)];
        if (Math.abs(x) === Math.abs(y) || (x > 0 && y > 0)) continue;
        const others = [0, 1].map(() => ({ x: r.int(-7, 7), y: r.int(-7, 7) }));
        const all = [{ x, y }, ...others];
        if (!distinctPairs(all)) continue;
        const points = named(r, r.shuffle(all));
        if (!readable(points)) continue;
        const name = points.find((p) => p.x === x && p.y === y)!.name!;
        return {
          type: 'multiple_choice',
          prompt: `What are the coordinates of point ${name}?`,
          correct: pair(x, y),
          // The coordinates swapped, and a sign dropped or changed.
          wrong: r.shuffle([pair(y, x), pair(-x, y), pair(x, -y), pair(-x, -y)]).slice(0, 3) as [string, string, string],
          explanation: `Point ${name} is ${fromAxis(x, false)}, so its x-coordinate is ${signed(x)}. It is ${fromAxis(y, true)}, so its y-coordinate is ${signed(y)}. Left and down are negative. The x-coordinate comes first: ${pair(x, y)}.`,
          hint: `Start at the origin. Do you go left or right to reach point ${name}? Up or down?`,
          figure: grid(points),
        };
      }
    },
  },
  {
    ...plane,
    id: 'math-6-coordinate-plane.find-point',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['coordinate-plane', 'negative-numbers'],
    generate(r): FamilyItem {
      for (;;) {
        const [x, y] = [nonZero(r, -7, 7), nonZero(r, -7, 7)];
        if (Math.abs(x) === Math.abs(y)) continue;
        // The point asked for, its reflections across each axis, and its coordinates swapped.
        const points = named(r, [
          { x, y },
          { x: -x, y },
          { x, y: -y },
          { x: y, y: x },
        ]);
        if (!readable(points)) continue;
        const [right, ...rest] = points;
        return {
          type: 'multiple_choice',
          prompt: `Which point is at ${pair(x, y)}?`,
          correct: `Point ${right!.name}`,
          wrong: rest.map((p) => `Point ${p.name}`) as [string, string, string],
          explanation: `${pair(x, y)} means ${Math.abs(x)} ${x > 0 ? 'right' : 'left'} of the origin, then ${Math.abs(y)} ${y > 0 ? 'up' : 'down'}. That is point ${right!.name}. Point ${rest[0]!.name} is at ${pair(-x, y)} and point ${rest[1]!.name} is at ${pair(x, -y)}: a sign changes which side of an axis a point is on.`,
          hint: 'A negative x-coordinate means left of the origin. A negative y-coordinate means down.',
          figure: grid(r.shuffle(points)),
        };
      }
    },
  },
  {
    ...plane,
    id: 'math-6-coordinate-plane.distance',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['coordinate-plane', 'distance', 'absolute-value'],
    generate(r): FamilyItem {
      for (;;) {
        const vertical = r.int(0, 1) === 0;
        const shared = r.int(-7, 7);
        const [a, b] = [r.int(-7, 7), r.int(-7, 7)];
        if (Math.abs(a - b) < 2) continue;
        const ends = vertical ? [{ x: shared, y: a }, { x: shared, y: b }] : [{ x: a, y: shared }, { x: b, y: shared }];
        const points = named(r, ends);
        if (!readable(points)) continue;
        const [p, q] = [points[0]!.name!, points[1]!.name!];
        return {
          type: 'fill_blank',
          prompt: `What is the distance between point ${p} and point ${q}, in units?`,
          answer: Math.abs(a - b),
          explanation: `Both points have the same ${vertical ? 'x' : 'y'}-coordinate, ${signed(shared)}, so they are on one ${vertical ? 'up-and-down' : 'side-to-side'} line. ${along(a, b, vertical, [p, q])}`,
          hint: `The points share a coordinate. How far is each one from the ${vertical ? 'x' : 'y'}-axis, and are they on the same side?`,
          figure: grid(points),
        };
      }
    },
  },
  {
    ...plane,
    id: 'math-6-coordinate-plane.map-distance',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['coordinate-plane', 'distance', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const place = r.pick(PLACES);
        const vertical = place.vertical ?? r.int(0, 1) === 0;
        const shared = r.int(-7, 7);
        const [a, b] = [nonZero(r, -7, 7), nonZero(r, -7, 7)];
        // Opposite sides of an axis, where adding the two distances is the point.
        if (Math.sign(a) === Math.sign(b)) continue;
        const ends = vertical ? [{ x: shared, y: a }, { x: shared, y: b }] : [{ x: a, y: shared }, { x: b, y: shared }];
        const points = named(r, ends);
        if (!readable(points)) continue;
        const [p, q] = [points[0]!.name!, points[1]!.name!];
        const d = Math.abs(a - b);
        return {
          type: 'fill_blank',
          prompt: place.text(p, q),
          answer: d,
          explanation: `${along(a, b, vertical, [p, q])} That is ${plural(d, place.unit)}.`,
          hint: 'The points are on opposite sides of an axis. How far is each one from it?',
          figure: grid(points),
        };
      }
    },
  },
  {
    ...polygons,
    id: 'math-6-polygons-coordinates.side-length',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['coordinate-plane', 'polygons', 'distance'],
    generate(r): FamilyItem {
      for (;;) {
        const [x1, x2, y1, y2] = [r.int(-7, 7), r.int(-7, 7), r.int(-7, 7), r.int(-7, 7)];
        if (Math.abs(x1 - x2) < 3 || Math.abs(y1 - y2) < 3) continue;
        // A rectangle, or a right triangle with its legs along the grid.
        const rectangle = r.int(0, 1) === 0;
        const corners = rectangle ? [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }] : [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x1, y: y2 }];
        const points = corners.map((p, i) => ({ ...p, name: LETTERS[i]! }));
        if (!readable(points)) continue;
        const across = r.int(0, 1) === 0;
        const [from, to] = across ? [points[0]!, points[1]!] : rectangle ? [points[1]!, points[2]!] : [points[0]!, points[2]!];
        const vertical = from.x === to.x;
        const [a, b] = vertical ? [from.y, to.y] : [from.x, to.x];
        const shape = rectangle ? `rectangle ${points.map((p) => p.name).join('')}` : `triangle ${points.map((p) => p.name).join('')}`;
        return {
          type: 'fill_blank',
          prompt: `What is the length of side ${from.name}${to.name} of ${shape}, in units?`,
          answer: Math.abs(a - b),
          explanation: `${from.name} is at ${pair(from.x, from.y)} and ${to.name} is at ${pair(to.x, to.y)}. They share the ${vertical ? 'x' : 'y'}-coordinate, so the side runs ${vertical ? 'up and down' : 'side to side'}. ${along(a, b, vertical, [from.name!, to.name!])}`,
          hint: `Which coordinate do ${from.name} and ${to.name} share? Compare the other one.`,
          figure: grid(points, true),
        };
      }
    },
  },
  {
    ...polygons,
    id: 'math-6-polygons-coordinates.perimeter-area',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['coordinate-plane', 'polygons', 'perimeter', 'area'],
    generate(r): FamilyItem {
      for (;;) {
        const [x1, x2, y1, y2] = [r.int(-7, 7), r.int(-7, 7), r.int(-7, 7), r.int(-7, 7)];
        const [w, h] = [Math.abs(x1 - x2), Math.abs(y1 - y2)];
        if (w < 3 || h < 3) continue;
        const points = [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }].map((p, i) => ({ ...p, name: LETTERS[i]! }));
        if (!readable(points)) continue;
        const name = points.map((p) => p.name).join('');
        const garden = r.int(0, 1) === 0;
        const perimeter = r.int(0, 1) === 0;
        const ask = perimeter ? (garden ? 'How many meters of fence go around it?' : 'What is its perimeter, in units?') : garden ? 'What is its area, in square meters?' : 'What is its area, in square units?';
        const lead = garden ? `Rectangle ${name} is a garden on a plan where each square is 1 meter.` : `Look at rectangle ${name}.`;
        return {
          type: 'fill_blank',
          prompt: `${lead} ${ask}`,
          answer: perimeter ? 2 * (w + h) : w * h,
          explanation: `Side ${points[0]!.name}${points[1]!.name} runs from ${signed(x1)} to ${signed(x2)} on the x-axis, so it is ${w} long. Side ${points[1]!.name}${points[2]!.name} runs from ${signed(y1)} to ${signed(y2)} on the y-axis, so it is ${h} long. ${perimeter ? `The perimeter is ${w} + ${h} + ${w} + ${h} = ${2 * (w + h)}.` : `The area is ${w} × ${h} = ${w * h}.`}`,
          hint: 'Find the length of each side from the coordinates of its ends.',
          figure: grid(points, true),
        };
      }
    },
  },
  {
    ...polygons,
    id: 'math-6-polygons-coordinates.fourth-corner',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['coordinate-plane', 'polygons', 'rectangles'],
    generate(r): FamilyItem {
      for (;;) {
        const [x1, x2, y1, y2] = [nonZero(r, -7, 7), r.int(-7, 7), r.int(-7, 7), nonZero(r, -7, 7)];
        if (Math.abs(x1 - x2) < 3 || Math.abs(y1 - y2) < 3 || Math.abs(x1) === Math.abs(y2)) continue;
        const shown = [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }].map((p, i) => ({ ...p, name: LETTERS[i]! }));
        // The fourth corner, and where it would be with its coordinates swapped or a sign changed.
        const pool = [pair(y2, x1), pair(-x1, y2), pair(x1, -y2)];
        if (!readable([...shown, { x: x1, y: y2, name: 'S' }])) continue;
        const [p, q, rr] = shown as [Point, Point, Point];
        return {
          type: 'multiple_choice',
          prompt: `Points ${p.name}, ${q.name} and ${rr.name} are three corners of rectangle ${p.name}${q.name}${rr.name}S. What are the coordinates of corner S?`,
          correct: pair(x1, y2),
          wrong: pool as [string, string, string],
          explanation: `S is across from ${q.name}. It has the same x-coordinate as ${p.name}, ${signed(x1)}, and the same y-coordinate as ${rr.name}, ${signed(y2)}. So S is at ${pair(x1, y2)}.`,
          hint: `Which corner is S lined up with going up and down? Which one going side to side?`,
          figure: grid(shown),
        };
      }
    },
  },
  {
    ...volume,
    id: 'math-6-volume-fractions.unit-fraction-cubes',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['volume', 'fractions', 'unit-cubes'],
    generate(r): FamilyItem {
      for (;;) {
        const k = r.pick([2, 3, 4]);
        const [l, w, h] = [r.int(2, 6), r.int(2, 4), r.int(2, 5)];
        const [one, many] = r.pick(UNITS);
        const count = l * w * h;
        const right: Frac = [count, k ** 3];
        // The count of cubes taken as the volume, and the edge fraction used once or twice instead of three times.
        const pool: Frac[] = [[count, 1], [count, k], [count, k * k]];
        if (pool.some((f) => sameValue(f, right))) continue;
        const unit: [string, string] = [one, many];
        const edges = [l, w, h].map((n) => show([n, k]));
        return {
          type: 'multiple_choice',
          prompt: `This box is packed with cubes that are 1/${k} ${one} on each edge, with no gaps. What is the volume of the box?`,
          correct: cubic(right, unit),
          wrong: pool.map((f) => cubic(f, unit)) as [string, string, string],
          explanation: `Each cube is 1/${k} × 1/${k} × 1/${k} = 1/${k ** 3} cubic ${one}. There are ${l} × ${w} × ${h} = ${count} cubes, so the volume is ${count} × 1/${k ** 3} = ${show(right)} cubic ${right[0] <= right[1] ? one : many}. Multiplying the edges gives the same: the box is ${edges.join(' by ')} ${many}, and ${edges.join(' × ')} = ${show(right)}.`,
          hint: `What is the volume of one small cube? How many cubes are there?`,
          figure: { kind: 'cubes', boxes: [{ length: l, width: w, height: h }], description: `A box built from cubes, ${plural(l, 'cube')} long, ${plural(w, 'cube')} wide and ${plural(h, 'cube')} tall.` },
        };
      }
    },
  },
  {
    ...volume,
    id: 'math-6-volume-fractions.multiply-edges',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['volume', 'fractions', 'formula'],
    generate(r): FamilyItem {
      for (;;) {
        const wholeAt = r.int(0, 2);
        const edges = [0, 1, 2].map((i) => edge(r, i === wholeAt)) as [Frac, Frac, Frac];
        const { thing, unit } = r.pick(BOXES);
        const [one, many] = unit;
        const right = times(...edges);
        // Adding the edges, multiplying the whole-number and fraction parts separately, and leaving out the height.
        const parts = edges.map(([n, d]) => [Math.floor(n / d), (n % d) / d] as const);
        const fractionParts = edges.filter(([n, d]) => n % d !== 0).map(([n, d]) => [n % d, d] as Frac);
        const split: Frac = add([parts.reduce((s, [wv]) => s * wv, 1), 1], times(...fractionParts));
        const pool: Frac[] = [add(...edges), split, times(edges[0], edges[1])];
        if (pool.some((f) => f[0] <= 0 || sameValue(f, right)) || new Set(pool.map(show)).size !== 3 || right[0] > 400 * right[1]) continue;
        return {
          type: 'multiple_choice',
          prompt: `${thing} is ${show(edges[0])} ${edges[0][0] <= edges[0][1] ? one : many} long, ${show(edges[1])} ${edges[1][0] <= edges[1][1] ? one : many} wide and ${show(edges[2])} ${edges[2][0] <= edges[2][1] ? one : many} tall. What is its volume?`,
          correct: cubic(right, unit),
          wrong: pool.map((f) => cubic(f, unit)) as [string, string, string],
          explanation: `Volume = length × width × height. Write the mixed numbers as fractions and multiply: ${edges.map(([n, d]) => (d === 1 ? String(n) : `${n}/${d}`)).join(' × ')} = ${show(right)}. The volume is ${cubic(right, unit)}.`,
          hint: 'Write each mixed number as a fraction before you multiply.',
        };
      }
    },
  },
  {
    ...volume,
    id: 'math-6-volume-fractions.base-times-height',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['volume', 'fractions', 'formula'],
    generate(r): FamilyItem {
      for (;;) {
        // A base of 1 1/2 to 12 3/4 square units, not a whole number (our choice).
        const d = r.pick([2, 4]);
        const base: Frac = [r.int(d + 1, 13 * d - 1), d];
        if (base[0] % d === 0 || gcd(base[0], d) !== 1) continue;
        const height = edge(r, r.int(0, 2) === 0);
        const { thing, unit } = r.pick(BOXES);
        const [one, many] = unit;
        const right = times(base, height);
        // Adding instead of multiplying, dividing, and halving as for a triangle.
        const pool: Frac[] = [add(base, height), [base[0] * height[1], base[1] * height[0]], [right[0], right[1] * 2]];
        if (pool.some((f) => sameValue(f, right)) || new Set(pool.map(show)).size !== 3) continue;
        return {
          type: 'multiple_choice',
          prompt: `${thing} has a base with an area of ${show(base)} square ${base[0] <= base[1] ? one : many}. It is ${show(height)} ${height[0] <= height[1] ? one : many} tall. What is its volume?`,
          correct: cubic(right, unit),
          wrong: pool.map((f) => cubic(f, unit)) as [string, string, string],
          explanation: `Volume = area of the base × height. Write the mixed numbers as fractions and multiply: ${[base, height].map(([n, dd]) => (dd === 1 ? String(n) : `${n}/${dd}`)).join(' × ')} = ${show(right)}. The volume is ${cubic(right, unit)}.`,
          hint: 'Multiply the area of the base by the height.',
        };
      }
    },
  },
];
