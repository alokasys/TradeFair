/**
 * Grade 8 geometry on the coordinate plane, built to the item specs in
 * content/specs/math/8/G.md:
 * - math-8-transformations: CCSS 8.G.A.1 and A.3, where translations,
 *   reflections, rotations and dilations take points, and what they keep;
 * - math-8-congruence-similarity: CCSS 8.G.A.2 and A.4, sequences of moves,
 *   congruent and similar shapes, and scale factors;
 * - math-8-distance-coordinates: CCSS 8.G.B.8, distances between points with
 *   the Pythagorean Theorem.
 * The plane runs from −8 to 8 on each axis, and every point drawn keeps to
 * the readability rules of grade 6's coordinate plane. An image's corners
 * are named with primes: P′ is the image of P. Wrong options come from the
 * misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { CoordinateGridFigure } from './figures.js';
import type { Rng } from './rng.js';
import { gridFigure, signed } from './math-5-coordinate-grid.js';
import { FOUR, readable } from './math-6-geometry.js';

const std = (code: string) => `CCSS.MATH.CONTENT.8.G.${code}`;
const transformations = { version: 1, skillId: 'math-8-transformations', subject: 'math' as const, gradeLevel: '8', tags: ['geometry', 'transformations', 'coordinate-plane'] };
const congruence = { version: 1, skillId: 'math-8-congruence-similarity', subject: 'math' as const, gradeLevel: '8', tags: ['geometry', 'congruence', 'similarity'] };
const distance = { version: 1, skillId: 'math-8-distance-coordinates', subject: 'math' as const, gradeLevel: '8', tags: ['geometry', 'pythagorean-theorem', 'coordinate-plane'] };

type Pt = { x: number; y: number };
type Point = CoordinateGridFigure['points'][number];
const LETTERS = ['P', 'Q', 'R', 'S', 'T', 'W'];
const pair = (p: Pt) => `(${signed(p.x)}, ${signed(p.y)})`;
const prime = (name: string) => `${name}′`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const same = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y;
const span = (ps: Pt[]) => ({
  x0: Math.min(...ps.map((p) => p.x)),
  x1: Math.max(...ps.map((p) => p.x)),
  y0: Math.min(...ps.map((p) => p.y)),
  y1: Math.max(...ps.map((p) => p.y)),
});
/** The boxes around two shapes don't touch, so neither is drawn over the other. */
function apart(a: Pt[], b: Pt[]): boolean {
  const [s, t] = [span(a), span(b)];
  return s.x1 < t.x0 || t.x1 < s.x0 || s.y1 < t.y0 || t.y1 < s.y0;
}
const grid = (points: Point[], image?: Point[]) => gridFigure('A coordinate plane.', FOUR, FOUR, points, true, image);

// ---------------------------------------------------------------------------
// Moves. `done` finishes "Triangle PQR is …"; `noun` names the move; `rule`
// is its coordinate rule.

interface Move {
  done: string;
  noun: string;
  rule: string;
  f: (p: Pt) => Pt;
  hint: string;
}
const minus = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);
function translation(a: number, b: number): Move {
  const parts = [a ? `${plural(Math.abs(a), 'unit')} ${a < 0 ? 'left' : 'right'}` : '', b ? `${plural(Math.abs(b), 'unit')} ${b < 0 ? 'down' : 'up'}` : ''].filter(Boolean).join(' and ');
  return {
    done: `translated ${parts}`,
    noun: `a translation ${parts}`,
    rule: `(x, y) → (${a ? `x ${minus(a)}` : 'x'}, ${b ? `y ${minus(b)}` : 'y'})`,
    f: (p) => ({ x: p.x + a, y: p.y + b }),
    hint: 'Moving left or right changes x. Moving up or down changes y.',
  };
}
const REFLECT_X: Move = { done: 'reflected across the x-axis', noun: 'a reflection across the x-axis', rule: '(x, y) → (x, −y)', f: (p) => ({ x: p.x, y: -p.y }), hint: 'A reflection across the x-axis flips a point up or down. Which coordinate changes?' };
const REFLECT_Y: Move = { done: 'reflected across the y-axis', noun: 'a reflection across the y-axis', rule: '(x, y) → (−x, y)', f: (p) => ({ x: -p.x, y: p.y }), hint: 'A reflection across the y-axis flips a point left or right. Which coordinate changes?' };
const TURN_CCW: Move = { done: 'rotated 90° counterclockwise about the origin', noun: 'a rotation 90° counterclockwise about the origin', rule: '(x, y) → (−y, x)', f: (p) => ({ x: -p.y, y: p.x }), hint: 'Turn the point a quarter turn about the origin. Where do its x and y end up?' };
const TURN_CW: Move = { done: 'rotated 90° clockwise about the origin', noun: 'a rotation 90° clockwise about the origin', rule: '(x, y) → (y, −x)', f: (p) => ({ x: p.y, y: -p.x }), hint: 'Turn the point a quarter turn about the origin. Where do its x and y end up?' };
const HALF_TURN: Move = { done: 'rotated 180° about the origin', noun: 'a rotation 180° about the origin', rule: '(x, y) → (−x, −y)', f: (p) => ({ x: -p.x, y: -p.y }), hint: 'A half turn about the origin takes a point to the opposite side. What happens to each coordinate?' };
const SWAP: Move = { done: 'reflected across the line y = x', noun: 'a reflection across the line y = x', rule: '(x, y) → (y, x)', f: (p) => ({ x: p.y, y: p.x }), hint: '' };
const ANTI_SWAP: Move = { done: '', noun: '', rule: '(x, y) → (−y, −x)', f: (p) => ({ x: -p.y, y: -p.x }), hint: '' };
const FLIPS = [REFLECT_X, REFLECT_Y, TURN_CCW, TURN_CW, HALF_TURN];
function dilation(k: number): Move {
  return {
    done: `dilated by a scale factor of ${k}, centered at the origin`,
    noun: `a dilation centered at the origin with a scale factor of ${k}`,
    rule: `(x, y) → (${k}x, ${k}y)`,
    f: (p) => ({ x: k * p.x, y: k * p.y }),
    hint: 'A dilation centered at the origin multiplies both coordinates by the same number.',
  };
}
/** The likely wrong moves for each move: the other flip or turn, the other direction, or the amounts swapped. */
function mistakes(m: Move, a = 0, b = 0, k = 0): Move[] {
  if (m === REFLECT_X) return [REFLECT_Y, HALF_TURN, SWAP];
  if (m === REFLECT_Y) return [REFLECT_X, HALF_TURN, SWAP];
  if (m === TURN_CCW) return [TURN_CW, HALF_TURN, SWAP];
  if (m === TURN_CW) return [TURN_CCW, HALF_TURN, SWAP];
  if (m === HALF_TURN) return [REFLECT_X, REFLECT_Y, ANTI_SWAP];
  if (k) {
    return [
      { ...ANTI_SWAP, rule: `(x, y) → (x + ${k}, y + ${k})`, f: (p) => ({ x: p.x + k, y: p.y + k }) },
      { ...ANTI_SWAP, rule: `(x, y) → (${k}x, y)`, f: (p) => ({ x: k * p.x, y: p.y }) },
      { ...ANTI_SWAP, rule: `(x, y) → (x, ${k}y)`, f: (p) => ({ x: p.x, y: k * p.y }) },
    ];
  }
  return [translation(b, a), translation(-a, -b), a && b ? translation(a, -b) : translation(-b, -a)];
}

/** A triangle with corners on the plane, at least 2 units across each way, with no corner on an axis. */
function triangle(r: Rng, lo: number, hi: number): Pt[] {
  for (;;) {
    const ps = Array.from({ length: 3 }, () => ({ x: r.int(lo, hi), y: r.int(lo, hi) }));
    const s = span(ps);
    const area2 = Math.abs((ps[1]!.x - ps[0]!.x) * (ps[2]!.y - ps[0]!.y) - (ps[2]!.x - ps[0]!.x) * (ps[1]!.y - ps[0]!.y));
    if (s.x1 - s.x0 >= 2 && s.y1 - s.y0 >= 2 && area2 >= 6 && ps.every((p) => p.x !== 0 && p.y !== 0)) return ps;
  }
}
const names3 = (r: Rng) => r.shuffle(LETTERS).slice(0, 3);
const label = (ps: Pt[], names: string[]): Point[] => ps.map((p, i) => ({ ...p, name: names[i]! }));
const imageOf = (ps: Pt[], names: string[], f: (p: Pt) => Pt): Point[] => ps.map((p, i) => ({ ...f(p), name: prime(names[i]!) }));
const maps = (m: Move, from: Pt[], to: Pt[]) => from.every((p, i) => same(m.f(p), to[i]!));

// ---------------------------------------------------------------------------
// Rectangles and right triangles to compare (8.G.A.2, A.4).

interface Shape {
  kind: 'rectangle' | 'right triangle';
  w: number;
  h: number;
}
/** Corners of the shape, its lower left at (x, y), with the right angle there for a triangle. */
function corners(s: Shape, x: number, y: number): Pt[] {
  return s.kind === 'rectangle'
    ? [
        { x, y },
        { x: x + s.w, y },
        { x: x + s.w, y: y + s.h },
        { x, y: y + s.h },
      ]
    : [
        { x, y },
        { x: x + s.w, y },
        { x, y: y + s.h },
      ];
}
const CONGRUENT = 'Congruent';
const SIMILAR = 'Similar, but not congruent';
const NEITHER = 'Neither congruent nor similar';
const CANT_TELL = "You can't tell from the graph";

// ---------------------------------------------------------------------------
// Distances (8.G.B.8).

const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
];
/** Two points whose horizontal and vertical distances are a and b, named and readable. */
function twoPoints(r: Rng, a: number, b: number): Point[] {
  for (;;) {
    const p = { x: r.int(-7, 7 - a), y: r.int(-7, 7 - b) };
    const q = { x: p.x + a, y: p.y + b };
    const [u, v] = r.int(0, 1) ? [p, q] : [{ x: p.x, y: q.y }, { x: q.x, y: p.y }];
    const [m, n] = names3(r);
    const points = label([u, v], [m!, n!]);
    if (readable(points) && [u, v].every((w) => w.x !== 0 && w.y !== 0)) return points;
  }
}
// Each map with a square size that fits it, in meters.
const MAPS: { text: (p: string, q: string, size: number) => string; size: number }[] = [
  { text: (p, q, s) => `On a map of a park, each square is ${s} meters. Point ${p} is a picnic table and point ${q} is a fountain. How far apart are they in a straight line, in meters?`, size: 10 },
  { text: (p, q, s) => `On a map of a town, each square is ${s} meters. Point ${p} is the library and point ${q} is the school. How far is it in a straight line from the library to the school, in meters?`, size: 100 },
  { text: (p, q, s) => `On a map of a lake, each square is ${s} meters. A boat sails in a straight line from point ${p} to point ${q}. How far does it sail, in meters?`, size: 20 },
  { text: (p, q, s) => `On a map of a campground, each square is ${s} meters. Point ${p} is a tent and point ${q} is the water pump. How far apart are they in a straight line, in meters?`, size: 5 },
];

export const gradeEightGeometryFamilies: ItemFamily[] = [
  {
    ...transformations,
    id: 'math-8-transformations.image-point',
    standards: [std('A.3')],
    dok: 1,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      for (;;) {
        const kind = r.int(0, 6);
        const k = kind === 6 ? 2 : 0;
        const [a, b] = [r.pick([-5, -4, -3, -2, 2, 3, 4, 5]), r.pick([-5, -4, -3, -2, 0, 2, 3, 4, 5])];
        const move = kind < 5 ? FLIPS[kind]! : k ? dilation(k) : translation(a, b);
        const ps = triangle(r, k ? -3 : -6, k ? 3 : 6);
        const names = names3(r);
        const points = label(ps, names);
        if (!readable(points)) continue;
        const i = r.int(0, 2);
        const p = ps[i]!;
        const answer = move.f(p);
        const wrong = mistakes(move, a, b, k).map((m) => m.f(p));
        const texts = [answer, ...wrong].map(pair);
        if (new Set(texts).size < 4) continue;
        return {
          type: 'multiple_choice',
          prompt: `Triangle ${names.join('')} is ${move.done}. What are the coordinates of ${prime(names[i]!)}, the image of point ${names[i]}?`,
          correct: texts[0]!,
          wrong: texts.slice(1) as [string, string, string],
          explanation: `${move.noun[0]!.toUpperCase()}${move.noun.slice(1)} follows the rule ${move.rule}. Point ${names[i]} is at ${pair(p)}, so ${prime(names[i]!)} is at ${pair(answer)}.`,
          hint: move.hint,
          figure: grid(points),
        };
      }
    },
  },
  {
    ...transformations,
    id: 'math-8-transformations.rule',
    standards: [std('A.3')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      for (;;) {
        const kind = r.int(0, 5);
        const [a, b] = [r.pick([-6, -5, -4, -3, 3, 4, 5, 6]), r.pick([-6, -5, -4, -3, 0, 3, 4, 5, 6])];
        const move = kind < 5 ? FLIPS[kind]! : translation(a, b);
        const ps = triangle(r, -7, 7);
        const names = names3(r);
        const points = label(ps, names);
        const image = imageOf(ps, names, move.f);
        if (!readable([...points, ...image]) || !apart(ps, image)) continue;
        const wrong = mistakes(move, a, b);
        if (new Set([move.rule, ...wrong.map((m) => m.rule)]).size < 4 || wrong.some((m) => maps(m, ps, image))) continue;
        const [p, q] = [points[0]!, image[0]!];
        return {
          type: 'multiple_choice',
          prompt: `Triangle ${names.map(prime).join('')} is the image of triangle ${names.join('')}. Which rule maps triangle ${names.join('')} onto it?`,
          correct: move.rule,
          wrong: wrong.map((m) => m.rule) as [string, string, string],
          explanation: `Point ${p.name} is at ${pair(p)}, and its image ${q.name} is at ${pair(q)}. The rule ${move.rule} takes every corner to its image, so it is ${move.noun}.`,
          hint: 'Pick one corner and compare its coordinates with its image’s. Then check the other corners.',
          figure: grid(points, image),
        };
      }
    },
  },
  {
    ...transformations,
    id: 'math-8-transformations.what-stays',
    standards: [std('A.1'), std('A.3')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const names = names3(r);
      const [p, q] = names as [string, string, string];
      const t = names.join('');
      const it = names.map(prime).join('');
      const k = r.int(0, 3) === 0 ? r.pick([2, 3]) : 0;
      const move = k ? dilation(k) : r.int(0, 1) ? r.pick(FLIPS) : translation(r.pick([-5, -3, 2, 4]), r.pick([-4, -2, 3, 5]));
      const times = k === 2 ? 'twice' : 'three times';
      const rigidTrue = [
        `${prime(p)}${prime(q)} is the same length as ${p}${q}.`,
        `Angle ${prime(p)} has the same measure as angle ${p}.`,
        `Triangle ${it} has the same area as triangle ${t}.`,
        `Triangle ${it} is congruent to triangle ${t}.`,
      ];
      const rigidFalse = [
        `${prime(p)}${prime(q)} is twice as long as ${p}${q}.`,
        `Angle ${prime(p)} is larger than angle ${p}.`,
        `Triangle ${it} has a larger area than triangle ${t}.`,
        `Triangle ${it} is in the same place as triangle ${t}.`,
      ];
      const dilationTrue = [
        `${prime(p)}${prime(q)} is ${times} as long as ${p}${q}.`,
        `Angle ${prime(p)} has the same measure as angle ${p}.`,
        `Triangle ${it} is similar to triangle ${t}.`,
      ];
      const dilationFalse = [
        `${prime(p)}${prime(q)} is the same length as ${p}${q}.`,
        `Angle ${prime(p)} is ${times} as large as angle ${p}.`,
        `Triangle ${it} has the same area as triangle ${t}.`,
        `Triangle ${it} is congruent to triangle ${t}.`,
      ];
      const [yes, no] = k ? [dilationTrue, dilationFalse] : [rigidTrue, rigidFalse];
      const n = r.int(1, 3);
      const correct = r.shuffle(yes).slice(0, n);
      const wrong = r.shuffle(no).slice(0, 5 - n);
      return {
        type: 'multi_select',
        prompt: `Triangle ${t} is ${move.done}, making triangle ${it}. Which must be true? Select all that apply.`,
        correct,
        wrong,
        explanation: k
          ? `A dilation by a scale factor of ${k} multiplies every length by ${k} and keeps every angle the same, so triangle ${it} is similar to triangle ${t}, but not congruent.`
          : `${move.noun[0]!.toUpperCase()}${move.noun.slice(1)} moves the triangle without stretching or bending it. Lengths, angles and area stay the same, so triangle ${it} is congruent to triangle ${t}.`,
        hint: k ? 'A dilation stretches or shrinks a figure. What changes, and what stays the same?' : 'Does this move change the size or shape of the triangle, or only where it is?',
      };
    },
  },
  {
    ...congruence,
    id: 'math-8-congruence-similarity.sequence',
    standards: [std('A.2')],
    dok: 2,
    difficultyTier: 'hard',
    generate(r): FamilyItem {
      for (;;) {
        const first = r.pick([REFLECT_X, REFLECT_Y, TURN_CCW, TURN_CW, HALF_TURN]);
        const [a, b] = [r.pick([-4, -3, -2, 2, 3, 4]), r.pick([-4, -3, -2, 0, 2, 3, 4])];
        const then = translation(a, b);
        const ps = triangle(r, -6, 6);
        const names = names3(r);
        const points = label(ps, names);
        const image = imageOf(ps, names, (p) => then.f(first.f(p)));
        if (!readable([...points, ...image]) || !apart(ps, image)) continue;
        const both = (m: Move, n: Move) => ({ text: `${m.noun[0]!.toUpperCase()}${m.noun.slice(1)}, then ${n.noun}`, f: (p: Pt) => n.f(m.f(p)) });
        const other = mistakes(first)[0]!;
        // The translation that takes one corner to its image, and no other.
        const d = { a: image[0]!.x - ps[0]!.x, b: image[0]!.y - ps[0]!.y };
        const slide = translation(d.a, d.b);
        const wrongs = [both(other, then), both(first, translation(-a, -b)), { text: `${slide.noun[0]!.toUpperCase()}${slide.noun.slice(1)}`, f: slide.f }];
        const right = both(first, then);
        if (!d.a && !d.b) continue;
        if (new Set([right.text, ...wrongs.map((w) => w.text)]).size < 4) continue;
        if (wrongs.some((w) => ps.every((p, i) => same(w.f(p), image[i]!)))) continue;
        return {
          type: 'multiple_choice',
          prompt: `Which sequence of moves maps triangle ${names.join('')} onto triangle ${names.map(prime).join('')}?`,
          correct: right.text,
          wrong: wrongs.map((w) => w.text) as [string, string, string],
          explanation: `${first.noun[0]!.toUpperCase()}${first.noun.slice(1)} takes ${names[0]} at ${pair(ps[0]!)} to ${pair(first.f(ps[0]!))}. Then ${then.noun} takes it to ${pair(image[0]!)}, where ${prime(names[0]!)} is. The other corners land on their images too.`,
          hint: 'Is the image flipped or turned? Undo that first, then see how far it slides.',
          figure: grid(points, image),
        };
      }
    },
  },
  {
    ...congruence,
    id: 'math-8-congruence-similarity.congruent-or-similar',
    standards: [std('A.2'), std('A.4')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      for (;;) {
        const kind = r.pick(['rectangle', 'right triangle'] as const);
        const base: Shape = { kind, w: r.int(2, 4), h: r.int(2, 4) };
        if (kind === 'rectangle' && base.w === base.h) continue;
        const answer = r.pick([CONGRUENT, SIMILAR, NEITHER]);
        const turned = r.int(0, 1) === 1;
        const k = r.pick([2, 0.5]);
        const sized =
          answer === CONGRUENT
            ? { w: base.w, h: base.h }
            : answer === SIMILAR
              ? { w: base.w * k, h: base.h * k }
              : r.pick([
                  { w: base.w + 2, h: base.h + 2 },
                  { w: base.w * 2, h: base.h },
                  { w: base.w, h: base.h + 3 },
                ]);
        const other: Shape = { kind, w: turned ? sized.h : sized.w, h: turned ? sized.w : sized.h };
        if (!Number.isInteger(other.w) || !Number.isInteger(other.h) || other.w < 2 || other.h < 2) continue;
        if (answer === NEITHER && (base.w * other.h === base.h * other.w || base.w * other.w === base.h * other.h)) continue;
        const names = r.shuffle(LETTERS).slice(0, kind === 'rectangle' ? 4 : 3);
        const ps = corners(base, r.int(-7, 7 - base.w), r.int(-7, 7 - base.h));
        const qs = corners(other, r.int(-7, 7 - other.w), r.int(-7, 7 - other.h));
        const points = label(ps, names);
        const image = label(qs, names.map(prime));
        if (!readable([...points, ...image]) || !apart(ps, qs)) continue;
        const [one, two] = [names.join(''), names.map(prime).join('')];
        const is = (name: string, s: Shape) => (kind === 'rectangle' ? `${name} is ${s.w} by ${s.h}` : `${name} has legs of ${s.w} and ${s.h}`);
        const why =
          answer === CONGRUENT
            ? `${is(one, base)}, and ${is(two, other)}. The sides are the same lengths, so rigid moves map one onto the other: congruent.`
            : answer === SIMILAR
              ? `${is(one, base)}, and ${is(two, other)}. Every side is multiplied by ${k === 2 ? '2' : '1/2'}, so a dilation and rigid moves map one onto the other: similar, but not congruent.`
              : `${is(one, base)}, and ${is(two, other)}. The sides don't grow by the same factor, so no dilation maps one onto the other: neither.`;
        return {
          type: 'multiple_choice',
          prompt: `Are ${kind} ${one} and ${kind} ${two} congruent, similar but not congruent, or neither?`,
          correct: answer,
          wrong: [CONGRUENT, SIMILAR, NEITHER, CANT_TELL].filter((c) => c !== answer) as [string, string, string],
          explanation: why,
          hint: 'Find the length of each side from the grid. Are they the same, or all multiplied by the same number?',
          figure: grid(points, image),
        };
      }
    },
  },
  {
    ...congruence,
    id: 'math-8-congruence-similarity.scale-factor',
    standards: [std('A.4')],
    dok: 1,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      for (;;) {
        // A factor of 3 leaves room only for corners at 1 and 2, so that triangle stays in the first quadrant, where no
        // axis numbers are near its letters. A factor of 2 makes a triangle at least 2 units across, off the −1 lines.
        const k = r.pick([2, 3]);
        const [sx, sy] = k === 3 ? [1, 1] : [r.pick([-1, 1]), r.pick([-1, 1])];
        const ps = Array.from({ length: 3 }, () => ({ x: sx * r.int(1, 5 - k), y: sy * r.int(1, 5 - k) }));
        const area2 = Math.abs((ps[1]!.x - ps[0]!.x) * (ps[2]!.y - ps[0]!.y) - (ps[2]!.x - ps[0]!.x) * (ps[1]!.y - ps[0]!.y));
        const s = span(ps);
        if (area2 === 0 || (k === 2 && (s.x1 - s.x0 < 2 || s.y1 - s.y0 < 2 || ps.some((p) => p.x === -1 || p.y === -1)))) continue;
        const names = names3(r);
        const points = label(ps, names);
        const image = imageOf(ps, names, dilation(k).f);
        if (!readable([...points, ...image]) || new Set([...ps, ...image].map((p) => `${p.x},${p.y}`)).size < 6) continue;
        // Ask for a length when two corners share a coordinate, or else the scale factor.
        const level = [[0, 1], [1, 2], [0, 2]].find(([i, j]) => ps[i!]!.x === ps[j!]!.x || ps[i!]!.y === ps[j!]!.y);
        if (level && r.int(0, 1)) {
          const [i, j] = level as [number, number];
          const len = Math.abs(ps[i]!.x - ps[j]!.x) + Math.abs(ps[i]!.y - ps[j]!.y);
          return {
            type: 'fill_blank',
            prompt: `Triangle ${names.map(prime).join('')} is a dilation of triangle ${names.join('')}, centered at the origin. Side ${names[i]}${names[j]} is ${plural(len, 'unit')} long. How long is side ${prime(names[i]!)}${prime(names[j]!)}?`,
            answer: k * len,
            explanation: `${prime(names[0]!)} is at ${pair(image[0]!)}, ${k} times the coordinates of ${names[0]} at ${pair(ps[0]!)}, so the scale factor is ${k}. Every length is multiplied by ${k}: ${k} × ${len} = ${k * len}.`,
            hint: 'Compare a corner with its image to find the scale factor. Then multiply.',
            figure: grid(points, image),
          };
        }
        return {
          type: 'fill_blank',
          prompt: `Triangle ${names.map(prime).join('')} is a dilation of triangle ${names.join('')}, centered at the origin. What is the scale factor?`,
          answer: k,
          explanation: `${names[0]} is at ${pair(ps[0]!)} and ${prime(names[0]!)} is at ${pair(image[0]!)}. Each coordinate is multiplied by ${k}, so the scale factor is ${k}.`,
          hint: 'Compare the coordinates of a corner with those of its image. What are they multiplied by?',
          figure: grid(points, image),
        };
      }
    },
  },
  {
    ...distance,
    id: 'math-8-distance-coordinates.distance',
    standards: [std('B.8')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const [a0, b0, c] = r.pick(TRIPLES);
      const [a, b] = r.int(0, 1) ? [a0, b0] : [b0, a0];
      const [p, q] = twoPoints(r, a, b);
      return {
        type: 'fill_blank',
        prompt: `What is the distance between point ${p!.name} and point ${q!.name}?`,
        answer: c,
        explanation: `Make a right triangle with ${p!.name}${q!.name} as its longest side. Its legs are ${a} and ${b} units long. ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}, so the distance is √${c * c} = ${c}.`,
        hint: 'Draw a right triangle with the segment between the points as its longest side. How long are its legs?',
        figure: gridFigure('A coordinate plane.', FOUR, FOUR, [p!, q!]),
      };
    },
  },
  {
    ...distance,
    id: 'math-8-distance-coordinates.map',
    standards: [std('B.8')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const [a0, b0, c] = r.pick(TRIPLES.slice(0, 2));
      const [a, b] = r.int(0, 1) ? [a0, b0] : [b0, a0];
      const [p, q] = twoPoints(r, a, b);
      const m = r.pick(MAPS);
      return {
        type: 'fill_blank',
        prompt: m.text(p!.name!, q!.name!, m.size),
        answer: c * m.size,
        explanation: `The points are ${a} squares apart one way and ${b} the other. ${a}² + ${b}² = ${c * c}, so they are √${c * c} = ${c} squares apart. Each square is ${m.size} meters, so that is ${c} × ${m.size} = ${c * m.size} meters.`,
        hint: 'Count the squares across and up between the points, then use the Pythagorean Theorem.',
        figure: gridFigure('A map on a coordinate plane.', FOUR, FOUR, [p!, q!]),
      };
    },
  },
  {
    ...distance,
    id: 'math-8-distance-coordinates.estimate',
    standards: [std('B.8')],
    dok: 2,
    difficultyTier: 'hard',
    generate(r): FamilyItem {
      for (;;) {
        const [a, b] = [r.int(1, 8), r.int(1, 8)];
        const sq = a * a + b * b;
        const n = Math.floor(Math.sqrt(sq));
        if (n * n === sq || n < 3) continue;
        const between = (lo: number) => `Between ${lo} and ${lo + 1}`;
        const wrong = [n - 1, n + 1, a + b - 1 !== n && a + b - 1 !== n - 1 && a + b - 1 !== n + 1 ? a + b - 1 : n + 2].map(between);
        const [p, q] = twoPoints(r, a, b);
        return {
          type: 'multiple_choice',
          prompt: `The distance between point ${p!.name} and point ${q!.name} is between which two whole numbers?`,
          correct: between(n),
          wrong: wrong as [string, string, string],
          explanation: `The legs of the right triangle are ${a} and ${b} units long. ${a}² + ${b}² = ${sq}, so the distance is √${sq}. ${n}² = ${n * n} and ${n + 1}² = ${(n + 1) * (n + 1)}, so √${sq} is between ${n} and ${n + 1}.`,
          hint: 'Find the square of the distance first. Which two perfect squares is it between?',
          figure: gridFigure('A coordinate plane.', FOUR, FOUR, [p!, q!]),
        };
      }
    },
  },
];
