/**
 * Grade 5 graphs on a coordinate grid, built to the item specs in
 * content/specs/math/5/G.md and OA.md:
 * - math-5-coordinate-grid: CCSS 5.G.A.1 and 5.G.A.2, reading and finding
 *   points in the first quadrant, and reading what a point on a graph means;
 * - math-5-patterns: CCSS 5.OA.B.3, the pairs of matching terms of two
 *   patterns, graphed.
 * Points sit where gridlines cross, so every coordinate is a whole number of
 * steps along its axis.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { CoordinateGridFigure } from './figures.js';
import type { Rng } from './rng.js';

const GA1 = 'CCSS.MATH.CONTENT.5.G.A.1';
const GA2 = 'CCSS.MATH.CONTENT.5.G.A.2';
const OA3 = 'CCSS.MATH.CONTENT.5.OA.B.3';

const grid = { version: 1, skillId: 'math-5-coordinate-grid', subject: 'math' as const, gradeLevel: '5' };
const patterns = { version: 1, skillId: 'math-5-patterns', subject: 'math' as const, gradeLevel: '5', standards: [OA3] };

// Not A to D, which letter the choices, nor O, X or Y, which name the origin and the axes.
const LETTERS = ['P', 'Q', 'R', 'S', 'T', 'W'];
const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const ORDINAL = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];

type Point = CoordinateGridFigure['points'][number];
type Axis = CoordinateGridFigure['x'] & { says?: string };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const pair = (x: number, y: number) => `(${x}, ${y})`;
const PLAIN: Axis = { top: 10, step: 1 };

/** −3 with a real minus sign. */
export const signed = (n: number) => (n < 0 ? `−${-n}` : String(n));

function axisText(name: 'x' | 'y', a: Axis): string {
  return `the ${name}-axis ${a.says ? `shows ${a.says} and ` : ''}is numbered ${a.step === 1 ? '' : `by ${a.step}s `}from ${signed(a.from ?? 0)} to ${a.top}`;
}

/** The figure and its text alternative. Axes that start below 0 make all four quadrants; `polygon` joins the points in order. */
export function gridFigure(title: string, x: Axis, y: Axis, points: Point[], polygon = false, image?: Point[]): CoordinateGridFigure {
  const where = [...points, ...(image ?? [])].map((p) => `${p.name ? `Point ${p.name}` : 'A point'} lines up with ${signed(p.x)} on the x-axis and ${signed(p.y)} on the y-axis.`);
  const strip = ({ from, top, step, label }: Axis) => ({ ...(from === undefined ? {} : { from }), top, step, ...(label ? { label } : {}) });
  return {
    kind: 'coordinate-grid',
    x: strip(x),
    y: strip(y),
    points,
    ...(polygon ? { polygon } : {}),
    ...(image ? { image } : {}),
    description: `${title} ${axisText('x', x).replace(/^t/, 'T')}, and ${axisText('y', y)}. ${where.join(' ')}`,
  };
}

/** Points joined in order by an open path, as on a graph of a story. */
export function gridPath(title: string, x: Axis, y: Axis, points: Point[]): CoordinateGridFigure {
  const { description, ...rest } = gridFigure(title, x, y, points);
  return { ...rest, path: true, description };
}

/**
 * A point's letter is drawn up and to the right of its dot, where it would
 * touch a point one square across and one square up.
 */
function labelsClear(points: Point[], x: Axis, y: Axis): boolean {
  return points.every((p) => !p.name || !points.some((q) => (q.x - p.x) / x.step === 1 && (q.y - p.y) / y.step === 1));
}

const named = (r: Rng, points: { x: number; y: number }[]): Point[] => {
  const letters = r.shuffle(LETTERS);
  return points.map((p, i) => ({ ...p, name: letters[i]! }));
};

type Story = {
  lead: (name: string) => string;
  title: string;
  x: Axis & { label: string; says: string; unit: string };
  y: Axis & { label: string; says: string; unit: string };
  forward: (name: string, x: number) => string;
  reverse: (name: string, y: number) => string;
  means: (name: string, x: number, y: number) => string;
};

const STORIES: Story[] = [
  {
    lead: () => 'The graph shows the height of a sunflower as it grew.',
    title: `A graph of a sunflower's height.`,
    x: { ...PLAIN, label: 'Weeks', says: 'weeks', unit: 'week' },
    y: { ...PLAIN, label: 'Height (cm)', says: 'height in centimeters', unit: 'centimeter' },
    forward: (_, x) => `How tall was the sunflower after ${plural(x, 'week')}, in centimeters?`,
    reverse: (_, y) => `After how many weeks was the sunflower ${plural(y, 'centimeter')} tall?`,
    means: (_, x, y) => `After ${plural(x, 'week')}, the sunflower was ${plural(y, 'centimeter')} tall.`,
  },
  {
    lead: (name) => `The graph shows the money ${name} saved.`,
    title: 'A graph of money saved.',
    x: { ...PLAIN, label: 'Weeks', says: 'weeks', unit: 'week' },
    y: { ...PLAIN, label: 'Dollars saved', says: 'dollars saved', unit: 'dollar' },
    forward: (name, x) => `How many dollars had ${name} saved after ${plural(x, 'week')}?`,
    reverse: (name, y) => `After how many weeks had ${name} saved ${plural(y, 'dollar')}?`,
    means: (name, x, y) => `After ${plural(x, 'week')}, ${name} had saved ${plural(y, 'dollar')}.`,
  },
  {
    lead: (name) => `The graph shows how many chapters of a book ${name} read.`,
    title: 'A graph of chapters read.',
    x: { ...PLAIN, label: 'Days', says: 'days', unit: 'day' },
    y: { ...PLAIN, label: 'Chapters read', says: 'chapters read', unit: 'chapter' },
    forward: (name, x) => `How many chapters had ${name} read after ${plural(x, 'day')}?`,
    reverse: (name, y) => `After how many days had ${name} read ${plural(y, 'chapter')}?`,
    means: (name, x, y) => `After ${plural(x, 'day')}, ${name} had read ${plural(y, 'chapter')}.`,
  },
  {
    lead: () => 'The graph shows how far some hikers walked.',
    title: 'A graph of miles walked.',
    x: { ...PLAIN, label: 'Hours', says: 'hours', unit: 'hour' },
    y: { ...PLAIN, label: 'Miles walked', says: 'miles walked', unit: 'mile' },
    forward: (_, x) => `How many miles had the hikers walked after ${plural(x, 'hour')}?`,
    reverse: (_, y) => `After how many hours had the hikers walked ${plural(y, 'mile')}?`,
    means: (_, x, y) => `After ${plural(x, 'hour')}, the hikers had walked ${plural(y, 'mile')}.`,
  },
  {
    lead: (name) => `The graph shows the laps ${name} swam at practice.`,
    title: 'A graph of laps swum.',
    x: { ...PLAIN, label: 'Minutes', says: 'minutes', unit: 'minute' },
    y: { ...PLAIN, label: 'Laps swum', says: 'laps swum', unit: 'lap' },
    forward: (name, x) => `How many laps had ${name} swum after ${plural(x, 'minute')}?`,
    reverse: (name, y) => `After how many minutes had ${name} swum ${plural(y, 'lap')}?`,
    means: (name, x, y) => `After ${plural(x, 'minute')}, ${name} had swum ${plural(y, 'lap')}.`,
  },
];

/** Four points going up from left to right, each coordinate from 1 to 10. */
function growth(r: Rng): { x: number; y: number }[] {
  const four = () => r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 4).sort((a, b) => a - b);
  const [xs, ys] = [four(), four()];
  return xs.map((x, i) => ({ x, y: ys[i]! }));
}

/**
 * Steps for two patterns' axes: the smallest that put every pair of matching
 * terms, up to the `last`th after 0, on a gridline crossing within 10 squares.
 */
function patternAxes(p: number, q: number, last: number): [Axis, Axis] | null {
  const xs = [1, 2].find((s) => p % s === 0 && last * p <= 10 * s);
  const ys = [1, 2, 3, 4, 5, 10].find((s) => q % s === 0 && last * q <= 10 * s);
  if (!xs || !ys) return null;
  return [
    { top: 10 * xs, step: xs, label: 'Pattern A', says: `Pattern A's terms` },
    { top: 10 * ys, step: ys, label: 'Pattern B', says: `Pattern B's terms` },
  ];
}

export const coordinateGridFamilies: ItemFamily[] = [
  {
    ...grid,
    id: 'math-5-coordinate-grid.read-point',
    standards: [GA1],
    dok: 1,
    difficultyTier: 'easy',
    tags: ['coordinate-plane', 'ordered-pairs'],
    generate(r): FamilyItem {
      for (;;) {
        const [x, y] = [r.int(0, 9), r.int(0, 9)];
        if (x === y) continue;
        const others = [0, 1].map(() => ({ x: r.int(0, 10), y: r.int(0, 10) }));
        const points = named(r, r.shuffle([{ x, y }, ...others]));
        if (new Set(points.map((p) => pair(p.x, p.y))).size !== 3 || !labelsClear(points, PLAIN, PLAIN)) continue;
        const name = points.find((p) => p.x === x && p.y === y)!.name;
        return {
          type: 'multiple_choice',
          prompt: `What are the coordinates of point ${name}?`,
          correct: pair(x, y),
          // The coordinates swapped, and one past the point along either axis or both, from counting the starting line as 1.
          wrong: r.shuffle([pair(y, x), pair(x + 1, y), pair(x, y + 1), pair(x + 1, y + 1)]).slice(0, 3) as [string, string, string],
          explanation: `Point ${name} lines up with ${x} on the x-axis, so its x-coordinate is ${x}. It lines up with ${y} on the y-axis, so its y-coordinate is ${y}. The x-coordinate comes first: ${pair(x, y)}.`,
          hint: `Which number on the x-axis does point ${name} line up with? That number comes first.`,
          figure: gridFigure('A coordinate grid.', PLAIN, PLAIN, points),
        };
      }
    },
  },
  {
    ...grid,
    id: 'math-5-coordinate-grid.find-point',
    standards: [GA1],
    dok: 1,
    difficultyTier: 'easy',
    tags: ['coordinate-plane', 'ordered-pairs'],
    generate(r): FamilyItem {
      for (;;) {
        const [x, y] = [r.int(1, 9), r.int(1, 9)];
        if (x === y) continue;
        // The point asked for, its coordinates swapped, one gridline off along an axis, and one anywhere else.
        const [dx, dy] = r.pick([[1, 0], [-1, 0], [0, 1], [0, -1]] as const);
        const points = named(r, [
          { x, y },
          { x: y, y: x },
          { x: x + dx, y: y + dy },
          { x: r.int(0, 10), y: r.int(0, 10) },
        ]);
        if (new Set(points.map((p) => pair(p.x, p.y))).size !== 4 || !labelsClear(points, PLAIN, PLAIN)) continue;
        const [right, swapped, ...rest] = points;
        return {
          type: 'multiple_choice',
          prompt: `Which point is at ${pair(x, y)}?`,
          correct: `Point ${right!.name}`,
          wrong: [`Point ${swapped!.name}`, ...rest.map((p) => `Point ${p.name}`)] as [string, string, string],
          explanation: `${pair(x, y)} means ${x} along the x-axis, then ${y} up the y-axis. Point ${right!.name} lines up with ${x} on the x-axis and ${y} on the y-axis. Point ${swapped!.name} is at ${pair(y, x)}, with the numbers the other way around.`,
          hint: 'The first number tells you how far to go right from the origin.',
          figure: gridFigure('A coordinate grid.', PLAIN, PLAIN, r.shuffle(points)),
        };
      }
    },
  },
  {
    ...grid,
    id: 'math-5-coordinate-grid.on-axis',
    standards: [GA1],
    dok: 2,
    difficultyTier: 'medium',
    tags: ['coordinate-plane', 'axes'],
    generate(r): FamilyItem {
      for (;;) {
        const [a, b, c, d] = [r.int(2, 10), r.int(2, 10), r.int(2, 10), r.int(2, 10)];
        // On the y-axis, on the x-axis, and one square off each.
        const points = named(r, [
          { x: 0, y: a },
          { x: b, y: 0 },
          { x: 1, y: c },
          { x: d, y: 1 },
        ]);
        if (!points.every((p, i) => points.every((q, j) => i === j || Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) >= 2))) continue;
        const [onY, onX, nearY, nearX] = points as [Point, Point, Point, Point];
        const yAxis = r.int(0, 1) === 0;
        const [right, other] = yAxis ? [onY, onX] : [onX, onY];
        return {
          type: 'multiple_choice',
          prompt: `Which point is on the ${yAxis ? 'y' : 'x'}-axis?`,
          correct: `Point ${right.name}`,
          wrong: [other, nearY, nearX].map((p) => `Point ${p.name}`) as [string, string, string],
          explanation: yAxis
            ? `A point on the y-axis is 0 units right of the origin, so its x-coordinate is 0. Point ${onY.name} is at ${pair(0, a)}. Point ${onX.name} is at ${pair(b, 0)}: its y-coordinate is 0, so it is on the x-axis.`
            : `A point on the x-axis is 0 units above the origin, so its y-coordinate is 0. Point ${onX.name} is at ${pair(b, 0)}. Point ${onY.name} is at ${pair(0, a)}: its x-coordinate is 0, so it is on the y-axis.`,
          hint: yAxis ? 'How far right of the origin is a point on the y-axis?' : 'How far above the origin is a point on the x-axis?',
          figure: gridFigure('A coordinate grid.', PLAIN, PLAIN, r.shuffle(points)),
        };
      }
    },
  },
  {
    ...grid,
    id: 'math-5-coordinate-grid.read-graph',
    standards: [GA2],
    dok: 2,
    difficultyTier: 'medium',
    tags: ['coordinate-plane', 'graphs', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const points = growth(r);
        const at = r.pick(points);
        // Reading the wrong axis would give the same number.
        if (at.x === at.y) continue;
        const story = r.pick(STORIES);
        const name = r.pick(NAMES);
        const forward = r.int(0, 1) === 0;
        return {
          type: 'fill_blank',
          prompt: `${story.lead(name)} ${forward ? story.forward(name, at.x) : story.reverse(name, at.y)}`,
          answer: forward ? at.y : at.x,
          explanation: forward
            ? `Go up from ${at.x} on the x-axis, which shows ${story.x.says}, to the point. It lines up with ${at.y} on the y-axis, which shows ${story.y.says}. So the answer is ${at.y}.`
            : `Go across from ${at.y} on the y-axis, which shows ${story.y.says}, to the point. It lines up with ${at.x} on the x-axis, which shows ${story.x.says}. So the answer is ${at.x}.`,
          hint: forward ? `Go up from ${at.x} on the x-axis to a point. Then look across to the y-axis.` : `Go across from ${at.y} on the y-axis to a point. Then look down to the x-axis.`,
          figure: gridFigure(story.title, story.x, story.y, points),
        };
      }
    },
  },
  {
    ...grid,
    id: 'math-5-coordinate-grid.point-meaning',
    standards: [GA2],
    dok: 2,
    difficultyTier: 'medium',
    tags: ['coordinate-plane', 'graphs', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const points: Point[] = growth(r);
        const i = r.int(0, 3);
        const { x, y } = points[i]!;
        if (x === y) continue;
        points[i] = { x, y, name: 'P' };
        // Another point at the swapped place would make that choice true of the graph, if not of P.
        if (points.some((p) => p.x === y && p.y === x) || !labelsClear(points, PLAIN, PLAIN)) continue;
        const story = r.pick(STORIES);
        const name = r.pick(NAMES);
        const dx = x === 10 ? -1 : x === 1 ? 1 : r.pick([-1, 1]);
        const dy = y === 10 ? -1 : y === 1 ? 1 : r.pick([-1, 1]);
        return {
          type: 'multiple_choice',
          prompt: `${story.lead(name)} What does point P show?`,
          correct: story.means(name, x, y),
          // The coordinates swapped, and one gridline off along each axis.
          wrong: [story.means(name, y, x), story.means(name, x + dx, y), story.means(name, x, y + dy)],
          explanation: `Point P lines up with ${x} on the x-axis, which shows ${story.x.says}, and ${y} on the y-axis, which shows ${story.y.says}. So it shows ${plural(x, story.x.unit)} and ${plural(y, story.y.unit)}.`,
          hint: 'What does the x-axis show? What does the y-axis show?',
          figure: gridFigure(story.title, story.x, story.y, points),
        };
      }
    },
  },
  {
    ...patterns,
    id: 'math-5-patterns.graph-compare',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['patterns', 'two-rules', 'coordinate-plane'],
    generate(r): FamilyItem {
      for (;;) {
        const [p, k, last] = [r.int(1, 6), r.int(2, 5), r.int(3, 4)];
        const q = p * k;
        // "2 more" and "2 times" would be the same choice when p = k = 2.
        if (q - p === k) continue;
        const axes = patternAxes(p, q, last);
        if (!axes) continue;
        const points = Array.from({ length: last + 1 }, (_, n) => ({ x: n * p, y: n * q }));
        const pairs = points.map((pt) => pair(pt.x, pt.y)).join(', ');
        const lead = `Pattern A and Pattern B both start at 0. The graph shows pairs of matching terms, with Pattern A's term first.`;
        const fig = gridFigure('A graph of two patterns.', ...axes, points);
        if (r.int(0, 1) === 0) {
          return {
            type: 'multiple_choice',
            prompt: `${lead} How does each term of Pattern B compare with the matching term of Pattern A?`,
            correct: `It is ${k} times as large.`,
            wrong: [`It is ${q - p} more.`, `It is ${k} more.`, `It is 1/${k} as large.`],
            explanation: `The points are ${pairs}. In each pair, Pattern B's term is ${k} times Pattern A's: ${p} × ${k} = ${q}, and ${2 * p} × ${k} = ${2 * q}. So each term of Pattern B is ${k} times the matching term of Pattern A.`,
            hint: 'Read the points. Compare each y-coordinate with its x-coordinate.',
            figure: fig,
          };
        }
        return {
          type: 'multiple_choice',
          prompt: `${lead} How does each term of Pattern A compare with the matching term of Pattern B?`,
          correct: `It is 1/${k} as large.`,
          wrong: [`It is ${q - p} less.`, `It is ${k} times as large.`, `It is ${k} less.`],
          explanation: `The points are ${pairs}. In each pair, Pattern A's term is 1/${k} of Pattern B's: ${q} ÷ ${k} = ${p}, and ${2 * q} ÷ ${k} = ${2 * p}. So each term of Pattern A is 1/${k} as large as the matching term of Pattern B.`,
          hint: 'Read the points. Compare each x-coordinate with its y-coordinate.',
          figure: fig,
        };
      }
    },
  },
  {
    ...patterns,
    id: 'math-5-patterns.graph-wrong-point',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['patterns', 'two-rules', 'coordinate-plane'],
    generate(r): FamilyItem {
      for (;;) {
        const [p, q] = [r.int(1, 6), r.int(2, 12)];
        if (p === q) continue;
        const axes = patternAxes(p, q, 4);
        if (!axes) continue;
        const [xAxis, yAxis] = axes;
        const n = r.int(1, 3);
        // Pattern A's term with the wrong term of Pattern B, or the pair the wrong way around.
        const [kind, wrongAt] = r.pick([
          ['later', { x: n * p, y: (n + 1) * q }],
          ['earlier', { x: n * p, y: (n - 1) * q }],
          ['swapped', { x: n * q, y: n * p }],
        ] as const);
        const fits = (pt: { x: number; y: number }) => pt.x % xAxis.step === 0 && pt.x <= xAxis.top && pt.y % yAxis.step === 0 && pt.y <= yAxis.top;
        if (!fits(wrongAt)) continue;
        const truth = [0, 1, 2, 3].map((m) => ({ x: m * p, y: m * q }));
        const points = named(r, truth.map((pt, m) => (m === n ? wrongAt : pt)));
        if (new Set(points.map((pt) => pair(pt.x, pt.y))).size !== 4 || !labelsClear(points, xAxis, yAxis)) continue;
        const wrong = points[n]!;
        const why = {
          later: `${wrong.x} is the ${ORDINAL[n + 1]} term of Pattern A, but ${wrong.y} is the ${ORDINAL[n + 2]} term of Pattern B`,
          earlier: `${wrong.x} is the ${ORDINAL[n + 1]} term of Pattern A, but ${wrong.y} is the ${ORDINAL[n]} term of Pattern B`,
          swapped: `its numbers are the wrong way around, since Pattern A's term comes first`,
        }[kind];
        return {
          type: 'multiple_choice',
          prompt: `Pattern A starts at 0 and adds ${p}. Pattern B starts at 0 and adds ${q}. Each point should pair a term of Pattern A with the matching term of Pattern B. Which point does not?`,
          correct: `Point ${wrong.name}`,
          wrong: points.filter((_, m) => m !== n).map((pt) => `Point ${pt.name}`) as [string, string, string],
          explanation: `The matching terms make the pairs ${truth.map((pt) => pair(pt.x, pt.y)).join(', ')}, with Pattern A's term first. Point ${wrong.name} is at ${pair(wrong.x, wrong.y)}: ${why}.`,
          hint: 'Write the first few terms of each pattern side by side. Then check each point.',
          figure: gridFigure('A graph of two patterns.', xAxis, yAxis, r.shuffle(points)),
        };
      }
    },
  },
];
