/**
 * Grade 8 angle facts (8.G.A.5): parallel lines cut by a transversal, and
 * the angles of triangles; the Pythagorean Theorem's proof and converse
 * (8.G.B.6); and slope triangles (8.EE.B.6).
 */
import type { TransversalFigure } from '@cognimesh/shared-types';
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { gcd } from './math-5-fractions.js';

const base = { version: 1, gradeLevel: '8', subject: 'math' as const, dok: 2 as const, difficultyTier: 'medium' as const };
const std = (code: string) => `CCSS.MATH.CONTENT.8.${code}`;
const parallel = { ...base, skillId: 'math-8-parallel-lines', standards: [std('G.A.5')], tags: ['angles', 'parallel-lines'] };
const triangles = { ...base, skillId: 'math-8-triangle-angles', standards: [std('G.A.5')], tags: ['angles', 'triangles'] };
const proof = { ...base, skillId: 'math-8-pythagorean-proof', standards: [std('G.B.6')], tags: ['pythagorean-theorem'] };
const slopes = { ...base, skillId: 'math-8-slope-triangles', standards: [std('EE.B.6')], tags: ['slope', 'similar-triangles'] };

/** Three different wrong strings, the likely mistakes first; null if there aren't three. */
function wrongOf(answer: string, candidates: string[]): [string, string, string] | null {
  const out = [...new Set(candidates)].filter((c) => c !== answer).slice(0, 3);
  return out.length === 3 ? (out as [string, string, string]) : null;
}
const deg = (n: number) => `${n}°`;
const degrees = (ns: number[]) => wrongOfNumbers(ns).map(deg);
const wrongOfNumbers = (ns: number[]) => ns.filter((n) => Number.isInteger(n) && n > 0);
const sign = (n: number) => (n < 0 ? '−' : '+');

// ---------- Parallel lines cut by a transversal ----------

type Crossing = TransversalFigure['angles'][number]['crossing'];
type Corner = TransversalFigure['angles'][number]['corner'];
type Spot = [Crossing, Corner];
const measureAt = (slant: number, corner: Corner) => (corner === 'above-right' || corner === 'below-left' ? slant : 180 - slant);
const WHERE: Record<Corner, string> = {
  'above-right': 'above it on the right',
  'above-left': 'above it on the left',
  'below-left': 'below it on the left',
  'below-right': 'below it on the right',
};
const OPPOSITE: Record<Corner, Corner> = { 'above-right': 'below-left', 'below-left': 'above-right', 'above-left': 'below-right', 'below-right': 'above-left' };
const NEXT: Record<Corner, Corner> = { 'above-right': 'above-left', 'above-left': 'below-left', 'below-left': 'below-right', 'below-right': 'above-right' };
// Every named pair of angles, with whether the two are equal or add up to 180°.
const PAIRS: { name: string; a: Spot; b: Spot; equal: boolean }[] = [
  ...(['upper', 'lower'] as const).flatMap((c) =>
    (['above-right', 'above-left', 'below-left', 'below-right'] as const).flatMap((k) => [
      ...(k === 'above-right' || k === 'above-left' ? [{ name: 'vertical angles', a: [c, k] as Spot, b: [c, OPPOSITE[k]] as Spot, equal: true }] : []),
      { name: 'a linear pair, together making a straight line', a: [c, k] as Spot, b: [c, NEXT[k]] as Spot, equal: false },
    ]),
  ),
  ...(['above-right', 'above-left', 'below-left', 'below-right'] as const).map((k) => ({ name: 'corresponding angles', a: ['upper', k] as Spot, b: ['lower', k] as Spot, equal: true })),
  { name: 'alternate interior angles', a: ['upper', 'below-left'], b: ['lower', 'above-right'], equal: true },
  { name: 'alternate interior angles', a: ['upper', 'below-right'], b: ['lower', 'above-left'], equal: true },
  { name: 'alternate exterior angles', a: ['upper', 'above-left'], b: ['lower', 'below-right'], equal: true },
  { name: 'alternate exterior angles', a: ['upper', 'above-right'], b: ['lower', 'below-left'], equal: true },
  { name: 'same-side interior angles', a: ['upper', 'below-left'], b: ['lower', 'above-left'], equal: false },
  { name: 'same-side interior angles', a: ['upper', 'below-right'], b: ['lower', 'above-right'], equal: false },
];
function transversal(r: Rng) {
  for (;;) {
    const slant = r.int(35, 145);
    if (Math.abs(slant - 90) < 15) continue;
    // Each kind of pair is as likely as any other, however many pairs it has.
    const name = r.pick([...new Set(PAIRS.map((p) => p.name))]);
    const pair = r.pick(PAIRS.filter((p) => p.name === name));
    const [given, unknown] = r.int(0, 1) === 0 ? [pair.a, pair.b] : [pair.b, pair.a];
    return { slant, pair, given, unknown, g: measureAt(slant, given[1]), u: measureAt(slant, unknown[1]) };
  }
}
const transversalFigure = (slant: number, given: Spot, g: number, unknown: Spot, label: string): TransversalFigure => ({
  kind: 'transversal',
  slant,
  angles: [
    { crossing: given[0], corner: given[1], label: deg(g) },
    { crossing: unknown[0], corner: unknown[1], label },
  ],
  description: `Two parallel lines, one above the other, crossed by a slanted line. Where it crosses the ${given[0]} line, the angle ${WHERE[given[1]]} is marked ${deg(g)}. Where it crosses the ${unknown[0]} line, the angle ${WHERE[unknown[1]]} is marked ${label}.`,
});

// ---------- Triangles ----------

const NAMES = [['PQR', 'STW'], ['JKL', 'MNP'], ['FGH', 'RST']] as const;

// ---------- The Pythagorean Theorem ----------

const TRIPLES = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => [3 * k, 4 * k, 5 * k]),
  ...[1, 2, 3].map((k) => [5 * k, 12 * k, 13 * k]),
  ...[1, 2].map((k) => [8 * k, 15 * k, 17 * k]),
  ...[1, 2].map((k) => [7 * k, 24 * k, 25 * k]),
] as [number, number, number][];
const isRight = (sides: number[]) => {
  const [a, b, c] = [...sides].sort((x, y) => x - y) as [number, number, number];
  return a * a + b * b === c * c;
};
/** A right triangle with one side changed by 1: still a triangle, but not a right one. */
function nearMiss(r: Rng, triple: [number, number, number]): [number, number, number] | null {
  const sides = [...triple] as [number, number, number];
  sides[r.int(0, 2)]! += r.pick([-1, 1]);
  const [a, b, c] = [...sides].sort((x, y) => x - y) as [number, number, number];
  return a + b > c && !isRight(sides) ? [a, b, c] : null;
}
const listSides = (s: number[]) => s.join(', ');

// ---------- Slope triangles ----------

/** "3x", "x", "(3/2)x". */
const slopeTerm = (p: number, q: number) => (q === 1 ? (p === 1 ? 'x' : `${p}x`) : `(${p}/${q})x`);
const slopeText = (p: number, q: number) => (q === 1 ? String(p) : `${p}/${q}`);
const withIntercept = (term: string, b: number) => (b === 0 ? `y = ${term}` : `y = ${term} ${sign(b)} ${Math.abs(b)}`);
function slope(r: Rng): [number, number] {
  for (;;) {
    const [p, q] = [r.int(1, 9), r.int(1, 4)];
    if (gcd(p, q) === 1 && p !== q) return [p, q];
  }
}

export const gradeEightAnglesProofSlopeFamilies: ItemFamily[] = [
  {
    ...parallel,
    id: 'math-8-parallel-lines.find-x',
    generate(r): FamilyItem {
      const { slant, pair, given, unknown, g, u } = transversal(r);
      return {
        type: 'multiple_choice',
        prompt: 'Two parallel lines are crossed by a transversal. What is x?',
        correct: deg(u),
        wrong: degrees([180 - u, 90, 360 - g]) as [string, string, string],
        explanation: pair.equal
          ? `The two marked angles are ${pair.name}, so they are equal: x = ${deg(u)}.`
          : `The two marked angles are ${pair.name}, so they add up to 180°: x = 180° − ${deg(g)} = ${deg(u)}.`,
        hint: 'Find where each marked angle sits at its crossing. Are the two angles equal, or do they add up to 180°?',
        figure: transversalFigure(slant, given, g, unknown, 'x'),
      };
    },
  },
  {
    ...parallel,
    id: 'math-8-parallel-lines.solve',
    generate(r): FamilyItem {
      for (;;) {
        const { slant, pair, given, unknown, g, u } = transversal(r);
        const k = r.int(2, 5);
        const x = r.int(5, Math.floor((u + 20) / k));
        const c = u - k * x;
        if (c === 0 || Math.abs(c) > 20) continue;
        const label = `${k}x ${sign(c)} ${Math.abs(c)}`;
        const other = pair.equal ? (180 - g - c) / k : (g - c) / k;
        const wrong = wrongOf(String(x), wrongOfNumbers([u, other, (u + c) / k, u / k, x + 10, x - 4]).map(String));
        if (!wrong) continue;
        const total = pair.equal ? g : 180 - g;
        return {
          type: 'multiple_choice',
          prompt: 'Two parallel lines are crossed by a transversal. What is the value of x?',
          correct: String(x),
          wrong,
          explanation: pair.equal
            ? `The two marked angles are ${pair.name}, so they are equal: ${label} = ${g}. So ${k}x = ${total - c}, and x = ${x}.`
            : `The two marked angles are ${pair.name}, so they add up to 180: ${label} + ${g} = 180. So ${label} = ${total}, ${k}x = ${total - c}, and x = ${x}.`,
          hint: 'Decide whether the two marked angles are equal or add up to 180°. Then write an equation and solve it.',
          figure: transversalFigure(slant, given, g, unknown, label),
        };
      }
    },
  },
  {
    ...triangles,
    id: 'math-8-triangle-angles.sum',
    dok: 1,
    generate(r): FamilyItem {
      for (;;) {
        const kind = r.int(0, 2);
        if (kind === 0) {
          const [a, b] = [r.int(20, 110), r.int(20, 110)];
          const c = 180 - a - b;
          if (c < 15 || a === b) continue;
          const wrong = wrongOf(deg(c), degrees([a + b, 360 - a - b, 180 - a, 180 - b]));
          if (!wrong) continue;
          return {
            type: 'multiple_choice',
            prompt: `Two angles of a triangle measure ${a}° and ${b}°. What is the third angle?`,
            correct: deg(c),
            wrong,
            explanation: `The angles of a triangle add up to 180°: 180° − ${a}° − ${b}° = ${deg(c)}.`,
            hint: 'What do the three angles of any triangle add up to?',
          };
        }
        if (kind === 1) {
          const top = 2 * r.int(10, 70);
          const each = (180 - top) / 2;
          const wrong = wrongOf(deg(each), degrees([180 - top, top, (360 - top) / 2, 180 - 2 * top]));
          if (!wrong) continue;
          return {
            type: 'multiple_choice',
            prompt: `In an isosceles triangle, the angle between the two equal sides is ${top}°. What is each of the other two angles?`,
            correct: deg(each),
            wrong,
            explanation: `The other two angles are equal, and all three add up to 180°: (180° − ${top}°) ÷ 2 = ${deg(each)}.`,
            hint: 'The two other angles are equal. What is left for them out of 180°?',
          };
        }
        const each = r.int(20, 85);
        const top = 180 - 2 * each;
        const wrong = wrongOf(deg(top), degrees([180 - each, each, 360 - 2 * each, 90 - each]));
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `An isosceles triangle has two equal angles of ${each}° each. What is the third angle?`,
          correct: deg(top),
          wrong,
          explanation: `The three angles add up to 180°: 180° − ${each}° − ${each}° = ${deg(top)}.`,
          hint: 'What do the three angles of any triangle add up to?',
        };
      }
    },
  },
  {
    ...triangles,
    id: 'math-8-triangle-angles.exterior',
    generate(r): FamilyItem {
      for (;;) {
        const [a, b] = [r.int(20, 80), r.int(20, 80)];
        const e = a + b;
        if (a === b || e >= 170) continue;
        if (r.int(0, 1) === 0) {
          const wrong = wrongOf(deg(b), degrees([180 - e, e + a, 180 - a, 180 - e - a]));
          if (!wrong) continue;
          return {
            type: 'multiple_choice',
            prompt: `An exterior angle of a triangle measures ${e}°. One of the two interior angles opposite it measures ${a}°. What is the other one?`,
            correct: deg(b),
            wrong,
            explanation: `An exterior angle equals the sum of the two interior angles opposite it. So ${a}° + x = ${e}°, and x = ${e}° − ${a}° = ${deg(b)}.`,
            hint: 'The exterior angle and the interior angle next to it make a straight line. What does that tell you about the other two angles?',
          };
        }
        const wrong = wrongOf(deg(e), degrees([180 - e, Math.abs(a - b), 360 - e, 180 - a]));
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `Two angles of a triangle measure ${a}° and ${b}°. What is the exterior angle at the third corner?`,
          correct: deg(e),
          wrong,
          explanation: `The third angle is 180° − ${a}° − ${b}° = ${180 - e}°, and the exterior angle makes a straight line with it: 180° − ${180 - e}° = ${deg(e)}. That is ${a}° + ${b}°, the two angles opposite it.`,
          hint: 'The exterior angle and the third angle make a straight line.',
        };
      }
    },
  },
  {
    ...triangles,
    id: 'math-8-triangle-angles.angle-angle',
    generate(r): FamilyItem {
      for (;;) {
        const [n1, n2] = r.pick(NAMES);
        const [a, b] = [r.int(25, 80), r.int(25, 80)];
        const c = 180 - a - b;
        if (c < 25 || new Set([a, b, c]).size < 3) continue;
        const similar = r.int(0, 1) === 0;
        const d = similar ? c : r.int(25, 80);
        const e = 180 - a - d;
        if (e < 25 || (!similar && (d === b || d === c || d === a || e === a))) continue;
        const list = (ns: number[]) => {
          const s = [...ns].sort((x, y) => x - y).map(deg);
          return `${s[0]}, ${s[1]} and ${s[2]}`;
        };
        const correct = similar ? `Yes: both have angles of ${list([a, b, c])}.` : `No: one has angles of ${list([a, b, c])}, the other ${list([a, d, e])}.`;
        const wrong = (
          similar
            ? [`No: one has a ${b}° angle and the other a ${d}° angle.`, `Yes: they share a ${a}° angle, and one equal angle is enough.`, 'No: similar triangles must be the same size.']
            : [`Yes: they share a ${a}° angle, and one equal angle is enough.`, 'Yes: the angles of each add up to 180°.', 'No: similar triangles must be the same size.']
        ) as [string, string, string];
        return {
          type: 'multiple_choice',
          prompt: `Triangle ${n1} has angles of ${a}° and ${b}°. Triangle ${n2} has angles of ${a}° and ${d}°. Are the two triangles similar?`,
          correct,
          wrong,
          explanation: `Find each third angle: 180° − ${a}° − ${b}° = ${c}°, and 180° − ${a}° − ${d}° = ${e}°. Triangles whose angles all match are similar, whatever their size${similar ? ', and these match' : ", and these don't"}.`,
          hint: 'Work out the third angle of each triangle first.',
        };
      }
    },
  },
  {
    ...proof,
    id: 'math-8-pythagorean-proof.area',
    generate(r): FamilyItem {
      for (;;) {
        const [a, b] = [r.int(1, 7), r.int(1, 7)];
        const n = a + b;
        if (n > 8) continue;
        const ask = r.int(0, 2);
        const tilted = a * a + b * b;
        const answer = ask === 2 ? 2 * a * b : tilted;
        const candidates = ask === 2 ? [4 * a * b, a * b, n * n, tilted] : [n * n, 2 * a * b, n * n - 4 * a * b, n * n - a * b];
        const wrong = wrongOf(String(answer), wrongOfNumbers(candidates).map(String));
        if (!wrong) continue;
        const half = a * b % 2 === 0 ? String((a * b) / 2) : `${(a * b - 1) / 2}.5`;
        const question = ['What is the area of the tilted square?', 'What is c², where c is the length of each hypotenuse?', 'What is the total area of the four triangles?'][ask]!;
        return {
          type: 'multiple_choice',
          prompt: `A square with sides of ${a} + ${b} = ${n} is split into five parts. Four are copies of a right triangle with legs ${a} and ${b}. The fifth is a tilted square whose sides are the triangles' hypotenuses. ${question}`,
          correct: String(answer),
          wrong,
          explanation:
            ask === 2
              ? `Each triangle's area is ½ × ${a} × ${b} = ${half}, so the four together are 4 × ${half} = ${answer}.`
              : `The big square's area is ${n} × ${n} = ${n * n}. Each triangle's area is ½ × ${a} × ${b} = ${half}, so the four take up ${2 * a * b}. The tilted square is what's left: ${n * n} − ${2 * a * b} = ${tilted}. That is ${a}² + ${b}², so c² = a² + b².`,
          hint: ask === 2 ? 'A right triangle’s area is half of one leg times the other.' : 'Find the big square’s area, then take away the four triangles.',
          figure: {
            kind: 'polygons',
            together: true,
            shapes: [
              { points: [[0, 0], [a, 0], [0, b]] },
              { points: [[a, 0], [n, 0], [n, a]] },
              { points: [[n, a], [n, n], [b, n]] },
              { points: [[b, n], [0, n], [0, b]] },
              { points: [[a, 0], [n, a], [b, n], [0, b]] },
            ],
            description: `A square with sides of ${n}, split into 5 parts: a right triangle, a right triangle, a right triangle, a right triangle, a tilted square.`,
          },
        };
      }
    },
  },
  {
    ...proof,
    id: 'math-8-pythagorean-proof.converse',
    generate(r): FamilyItem {
      for (;;) {
        const triple = r.pick(TRIPLES);
        const right = r.int(0, 1) === 0;
        const sides = right ? triple : nearMiss(r, triple);
        if (!sides) continue;
        const [a, b, c] = sides;
        const u = r.pick(['cm', 'in', 'ft', 'm']);
        const yes = `Yes: ${a}² + ${b}² = ${a * a + b * b}, which is ${c}².`;
        const no = (x: number, y: number, z: number) => `No: ${x}² + ${y}² = ${x * x + y * y}, but ${z}² = ${z * z}.`;
        const correct = right ? yes : no(a, b, c);
        const wrong = (
          right
            ? [no(a, c, b), `No: ${a} + ${b} = ${a + b}, not ${c}.`, no(b, c, a)]
            : [`Yes: ${a} + ${b} is more than ${c}.`, `Yes: ${a}² + ${b}² is close to ${c}².`, `Yes: the longest side is ${c} ${u}.`]
        ) as [string, string, string];
        const shown = r.shuffle(sides);
        return {
          type: 'multiple_choice',
          prompt: `A triangle has sides of ${shown[0]} ${u}, ${shown[1]} ${u} and ${shown[2]} ${u}. Is it a right triangle?`,
          correct,
          wrong,
          explanation: `A right angle can only be across from the longest side, ${c} ${u}. ${a}² + ${b}² = ${a * a} + ${b * b} = ${a * a + b * b}, and ${c}² = ${c * c}. ${right ? 'They are equal, so it is a right triangle.' : 'They are not equal, so it is not a right triangle.'}`,
          hint: 'Square the two shorter sides and add them. Compare that with the square of the longest side.',
        };
      }
    },
  },
  {
    ...proof,
    id: 'math-8-pythagorean-proof.which-set',
    dok: 1,
    generate(r): FamilyItem {
      for (;;) {
        const not = r.int(0, 1) === 1;
        const triples = r.shuffle(TRIPLES);
        const rights = triples.slice(0, not ? 3 : 1).map((t) => listSides(t));
        const misses: string[] = [];
        for (const t of triples.slice(3)) {
          const m = nearMiss(r, t);
          if (m && !misses.includes(listSides(m))) misses.push(listSides(m));
          if (misses.length === (not ? 1 : 3)) break;
        }
        const all = [...rights, ...misses];
        if (new Set(all).size !== 4) continue;
        return {
          type: 'multiple_choice',
          prompt: `Which set of side lengths ${not ? 'does not make' : 'makes'} a right triangle?`,
          correct: not ? misses[0]! : rights[0]!,
          wrong: (not ? rights : misses) as [string, string, string],
          explanation: not
            ? `For ${misses[0]}, the squares of the two shorter sides don't add up to the square of the longest, so it isn't a right triangle. In each of the others they do.`
            : `For ${rights[0]}, the squares of the two shorter sides add up to the square of the longest, so it is a right triangle. In each of the others they don't.`,
          hint: 'For each set, square the two shorter sides and add them. Is that the square of the longest side?',
        };
      }
    },
  },
  {
    ...slopes,
    id: 'math-8-slope-triangles.another',
    generate(r): FamilyItem {
      for (;;) {
        const [p, q] = slope(r);
        const [s1, s2] = [r.int(1, 5), r.int(1, 5)];
        if (s1 === s2) continue;
        const [rise1, run1, rise2, run2] = [p * s1, q * s1, p * s2, q * s2];
        const wrong = wrongOf(String(rise2), wrongOfNumbers([rise1 + run2 - run1, (run2 * run1) / rise1, rise2 + p, rise2 - p, rise1 + run2]).map(String));
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `On a line, a slope triangle has a rise of ${rise1} and a run of ${run1}. Another slope triangle on the same line has a run of ${run2}. What is its rise?`,
          correct: String(rise2),
          wrong,
          explanation: `Slope triangles on the same line are similar, so rise ÷ run is the same for both: ${rise1}/${run1} = ${slopeText(p, q)}. So the rise is ${slopeText(p, q)} × ${run2} = ${rise2}.`,
          hint: 'The two triangles are similar. What is rise ÷ run for the first one?',
        };
      }
    },
  },
  {
    ...slopes,
    id: 'math-8-slope-triangles.through-origin',
    dok: 1,
    generate(r): FamilyItem {
      for (;;) {
        const [p, q] = slope(r);
        const s = r.int(1, 4);
        const [x, y] = [q * s, p * s];
        if (s === 1 && q === 1) continue;
        const correct = `y = ${slopeTerm(p, q)}`;
        const added = y > x ? `y = x + ${y - x}` : `y = x − ${x - y}`;
        const wrong = wrongOf(correct, [`y = ${slopeTerm(q, p)}`, added, `y = ${slopeTerm(y, 1)}`, `y = ${slopeTerm(x, 1)}`]);
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `A line goes through the origin and the point (${x}, ${y}). Which equation describes the line?`,
          correct,
          wrong,
          explanation: `A slope triangle from (0, 0) to (${x}, ${y}) has a rise of ${y} and a run of ${x}, so the slope is ${y}/${x} = ${slopeText(p, q)}. Any point (x, y) on the line makes a similar triangle with the origin, so y/x = ${slopeText(p, q)}: ${correct}.`,
          hint: 'Draw a slope triangle from the origin to the point. What is rise ÷ run?',
        };
      }
    },
  },
  {
    ...slopes,
    id: 'math-8-slope-triangles.intercept',
    generate(r): FamilyItem {
      for (;;) {
        const [p, q] = slope(r);
        const s = r.int(1, 3);
        const [rise, run] = [p * s, q * s];
        const b = r.int(-9, 9);
        if (b === 0 || run === 1) continue;
        const correct = withIntercept(slopeTerm(p, q), b);
        const candidates = [withIntercept(slopeTerm(rise, 1), b), withIntercept(slopeTerm(q, p), b), `y = ${slopeTerm(p, q)}`, ...(q === 1 && b > 0 ? [withIntercept(slopeTerm(b, 1), p)] : []), withIntercept(slopeTerm(p, q), -b)];
        const wrong = wrongOf(correct, candidates);
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `A line crosses the y-axis at (0, ${b < 0 ? `−${-b}` : b}). A slope triangle on the line has a rise of ${rise} and a run of ${run}. Which equation describes the line?`,
          correct,
          wrong,
          explanation: `Every slope triangle on the line gives the same slope: ${rise} ÷ ${run} = ${slopeText(p, q)}. The line crosses the y-axis at ${b < 0 ? `−${-b}` : b}, so b = ${b < 0 ? `−${-b}` : b}: ${correct}.`,
          hint: 'The slope is rise ÷ run. Where the line crosses the y-axis gives b in y = mx + b.',
        };
      }
    },
  },
];
