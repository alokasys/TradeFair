/**
 * Grade 1 composing shapes (1.G.A.2): composite shapes from rectangles,
 * squares, trapezoids and triangles, drawn as parts touching on one grid (a
 * `polygons` figure with `together`). Beyond kindergarten's, the parts can be
 * of different kinds, and trapezoids come in as parts and wholes.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import { figure, turn, type Pt } from './math-K-compose.js';

const base = { version: 1, gradeLevel: '1', subject: 'math' as const, dok: 1 as const, difficultyTier: 'easy' as const };
const STANDARD = 'CCSS.MATH.CONTENT.1.G.A.2';

// Each part with what it is, so mixed parts can be named and counted.
type Part = { kind: 'triangle' | 'square' | 'rectangle' | 'trapezoid'; points: Pt[] };
const COMPOSITES: { whole: string; parts: Part[] }[] = [
  {
    whole: 'trapezoid',
    parts: [
      { kind: 'triangle', points: [[0, 2], [2, 0], [2, 2]] },
      { kind: 'square', points: [[2, 0], [4, 0], [4, 2], [2, 2]] },
      { kind: 'triangle', points: [[4, 0], [6, 2], [4, 2]] },
    ],
  },
  {
    whole: 'trapezoid',
    parts: [
      { kind: 'triangle', points: [[0, 2], [2, 0], [2, 2]] },
      { kind: 'triangle', points: [[2, 0], [4, 2], [2, 2]] },
      { kind: 'triangle', points: [[2, 0], [4, 0], [4, 2]] },
      { kind: 'triangle', points: [[4, 0], [6, 2], [4, 2]] },
    ],
  },
  {
    whole: 'rectangle',
    parts: [
      { kind: 'trapezoid', points: [[0, 0], [4, 0], [2, 2], [0, 2]] },
      { kind: 'trapezoid', points: [[4, 0], [6, 0], [6, 2], [2, 2]] },
    ],
  },
  {
    whole: 'triangle',
    parts: [
      { kind: 'trapezoid', points: [[0, 0], [4, 0], [2, 2], [0, 2]] },
      { kind: 'triangle', points: [[0, 2], [2, 2], [0, 4]] },
    ],
  },
  {
    whole: 'hexagon',
    parts: [
      { kind: 'trapezoid', points: [[0, 2], [2, 0], [4, 0], [6, 2]] },
      { kind: 'trapezoid', points: [[0, 2], [6, 2], [4, 4], [2, 4]] },
    ],
  },
  {
    whole: 'rectangle',
    parts: [
      { kind: 'square', points: [[0, 0], [2, 0], [2, 2], [0, 2]] },
      { kind: 'rectangle', points: [[2, 0], [6, 0], [6, 2], [2, 2]] },
    ],
  },
  {
    whole: 'square',
    parts: [
      { kind: 'rectangle', points: [[0, 0], [4, 0], [4, 2], [0, 2]] },
      { kind: 'triangle', points: [[0, 2], [4, 2], [4, 4]] },
      { kind: 'triangle', points: [[0, 2], [4, 4], [0, 4]] },
    ],
  },
  {
    whole: 'rectangle',
    parts: [
      { kind: 'triangle', points: [[0, 0], [2, 0], [0, 2]] },
      { kind: 'trapezoid', points: [[2, 0], [6, 0], [6, 2], [0, 2]] },
    ],
  },
  {
    whole: 'rectangle',
    parts: [
      { kind: 'square', points: [[0, 0], [2, 0], [2, 2], [0, 2]] },
      { kind: 'triangle', points: [[2, 0], [4, 0], [4, 2]] },
      { kind: 'triangle', points: [[2, 0], [4, 2], [2, 2]] },
    ],
  },
  {
    whole: 'triangle',
    parts: [
      { kind: 'square', points: [[0, 0], [2, 0], [2, 2], [0, 2]] },
      { kind: 'triangle', points: [[2, 0], [4, 0], [2, 2]] },
      { kind: 'triangle', points: [[0, 2], [2, 2], [0, 4]] },
    ],
  },
  {
    whole: 'hexagon',
    parts: [
      { kind: 'triangle', points: [[0, 2], [2, 0], [2, 4]] },
      { kind: 'rectangle', points: [[2, 0], [4, 0], [4, 4], [2, 4]] },
      { kind: 'triangle', points: [[4, 0], [6, 2], [4, 4]] },
    ],
  },
  {
    whole: 'trapezoid',
    parts: [
      { kind: 'rectangle', points: [[0, 0], [4, 0], [4, 2], [0, 2]] },
      { kind: 'triangle', points: [[4, 0], [6, 2], [4, 2]] },
    ],
  },
];
const WHOLES = ['square', 'rectangle', 'triangle', 'hexagon', 'trapezoid', 'circle'];
const KINDS = ['triangle', 'square', 'rectangle', 'trapezoid'] as const;

const counted = (n: number, kind: string) => (n === 1 ? `${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind}` : `${n === 2 ? 'two' : n === 3 ? 'three' : 'four'} ${kind}s`);
/** "two triangles and a square": every kind of part, most first. */
function partsList(parts: Part[]): string {
  const kinds = KINDS.map((k) => ({ k, n: parts.filter((p) => p.kind === k).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const words = kinds.map(({ k, n }) => counted(n, k));
  return words.length === 1 ? words[0]! : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
// For screen readers: each part by its sides, so the kinds can be worked out, not read off.
const SIDES: Record<Part['kind'], string> = {
  triangle: 'a part with 3 sides',
  square: 'a part with 4 equal sides and square corners',
  rectangle: 'a part with 4 square corners and 2 long and 2 short sides',
  trapezoid: 'a part with 4 sides and just 2 of them parallel',
};
const sides = (parts: Part[]) => parts.map((p) => SIDES[p.kind]).join(', ');
// What else each kind can rightly be called: a square is a rectangle, and both are trapezoids by the
// inclusive definition. A wrong choice never names the parts in one of these other true ways.
const ALSO: Record<Part['kind'], Part['kind'][]> = { square: ['rectangle', 'trapezoid'], rectangle: ['trapezoid'], trapezoid: [], triangle: [] };
function alsoTrue(actual: Part['kind'][], said: Part['kind'][]): boolean {
  const permutations = (xs: Part['kind'][]): Part['kind'][][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
  return permutations(said).some((p) => p.every((k, i) => k === actual[i] || ALSO[actual[i]!].includes(k)));
}

export const gradeOneComposeFamilies: ItemFamily[] = [
  {
    ...base,
    skillId: 'math-1-compose-shapes',
    id: 'math-1-compose-shapes.what-shape',
    standards: [STANDARD],
    tags: ['geometry', 'composing'],
    dok: 2,
    generate(r): FamilyItem {
      const c = r.pick(COMPOSITES);
      const parts = turn(c.parts.map((p) => p.points), r.int(0, 3));
      // A square is a rectangle, and both are trapezoids by some definitions, so none is offered against another.
      const clash: Record<string, string[]> = { square: ['rectangle', 'trapezoid'], rectangle: ['square', 'trapezoid'], trapezoid: [] };
      const pool = WHOLES.filter((w) => w !== c.whole && !(clash[c.whole] ?? []).includes(w));
      const said = partsList(c.parts);
      return {
        type: 'multiple_choice',
        prompt: `${said[0]!.toUpperCase()}${said.slice(1)} touch side to side. What big shape do they make?`,
        correct: c.whole,
        wrong: r.shuffle(pool).slice(0, 3) as [string, string, string],
        explanation: `Put together, ${said} make ${/^[aeiou]/.test(c.whole) ? 'an' : 'a'} ${c.whole}. Trace around the outside to see it.`,
        hint: 'Trace around the outside of the picture. Count its sides and corners.',
        figure: figure(parts, `${c.parts.length} parts put together, each one shaded: ${sides(c.parts)}.`),
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-compose-shapes',
    id: 'math-1-compose-shapes.which-parts',
    standards: [STANDARD],
    tags: ['geometry', 'composing'],
    dok: 2,
    generate(r): FamilyItem {
      const c = r.pick(COMPOSITES);
      const parts = turn(c.parts.map((p) => p.points), r.int(0, 3));
      const right = partsList(c.parts);
      // Other mixes of the same number of parts, so counting parts alone doesn't find the answer.
      const n = c.parts.length;
      const mixes: Part['kind'][][] = [];
      const grow = (so: Part['kind'][], from: number) => {
        if (so.length === n) return void mixes.push(so);
        for (let i = from; i < KINDS.length; i++) grow([...so, KINDS[i]!], i);
      };
      grow([], 0);
      const actual = c.parts.map((p) => p.kind);
      // From the mixes whose names are about as long as the answer, so length gives nothing away.
      const named = mixes.filter((m) => !alsoTrue(actual, m)).map((m) => partsList(m.map((kind) => ({ kind, points: [] }))));
      const close = [...named].sort((x, y) => Math.abs(x.length - right.length) - Math.abs(y.length - right.length)).slice(0, 6);
      const wrong = r.shuffle(close).slice(0, 3);
      return {
        type: 'multiple_choice',
        prompt: `This shape is made of ${n} parts. Which parts are they?`,
        correct: right,
        wrong: wrong as [string, string, string],
        explanation: `The lines split it into ${right}.`,
        hint: 'Look at each shaded part. Count its sides and look at its corners.',
        figure: figure(parts, `A shape split into ${n} shaded parts: ${sides(c.parts)}.`),
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-compose-shapes',
    id: 'math-1-compose-shapes.how-many-of',
    standards: [STANDARD],
    tags: ['geometry', 'composing', 'counting'],
    generate(r): FamilyItem {
      // Only mixes, so counting the parts alone doesn't give the answer.
      const c = r.pick(COMPOSITES.filter((x) => new Set(x.parts.map((p) => p.kind)).size > 1));
      const parts = turn(c.parts.map((p) => p.points), r.int(0, 3));
      // Only a kind no other part could also be called, so the count isn't in doubt.
      const kind = r.pick([...new Set(c.parts.map((p) => p.kind))].filter((k) => !c.parts.some((p) => ALSO[p.kind].includes(k))));
      const n = c.parts.filter((p) => p.kind === kind).length;
      const others = [c.parts.length, n + 1, n - 1 >= 0 ? n - 1 : n + 2, n + 2].filter((x, i, xs) => x !== n && x >= 0 && xs.indexOf(x) === i);
      return {
        type: 'multiple_choice',
        prompt: `Look at the shape. How many ${kind}s are in it?`,
        correct: String(n),
        wrong: others.slice(0, 3).map(String) as [string, string, string],
        explanation: `The shape is made of ${partsList(c.parts)}, so ${n === 1 ? `there is 1 ${kind}` : `there are ${n} ${kind}s`}.`,
        hint: `Check each shaded part. Is it ${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind}?`,
        figure: figure(parts, `A shape split into ${c.parts.length} shaded parts: ${sides(c.parts)}.`),
      };
    },
  },
];
