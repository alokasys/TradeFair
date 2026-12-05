/**
 * Grade 8 describing functions from their graphs (8.F.B.5): where a graph of
 * a situation goes up, stays level or goes down, how fast, and for how long.
 * Each graph is four straight parts through P, Q, R, S and T on the
 * coordinate grid's open path.
 */
import type { CoordinateGridFigure } from '@cognimesh/shared-types';
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { gridPath } from './math-5-coordinate-grid.js';

const base = {
  version: 1,
  gradeLevel: '8',
  subject: 'math' as const,
  dok: 2 as const,
  difficultyTier: 'medium' as const,
  skillId: 'math-8-describe-graphs',
  standards: ['CCSS.MATH.CONTENT.8.F.B.5'],
  tags: ['functions', 'graphs'],
};

type Kind = 'up' | 'flat' | 'down';
type Axis = CoordinateGridFigure['x'] & { says: string };
type Situation = {
  title: string;
  thing: string;
  x: Axis;
  y: Axis;
  xUnit: string;
  yUnit: string;
  flat: string;
  down: string;
  fastest: string;
};
const SITUATIONS: Situation[] = [
  {
    title: "A graph of Maya's distance from home during a bike ride.",
    thing: "Maya's distance from home",
    x: { top: 50, step: 5, label: 'Time (minutes)', says: 'time in minutes' },
    y: { top: 10, step: 1, label: 'Distance (km)', says: 'distance in kilometers' },
    xUnit: 'minutes',
    yUnit: 'km',
    flat: 'does Maya stay the same distance from home',
    down: 'is Maya coming back toward home',
    fastest: 'is Maya moving away from home fastest',
  },
  {
    title: 'A graph of the water in a tank.',
    thing: 'The water in the tank',
    x: { top: 10, step: 1, label: 'Time (minutes)', says: 'time in minutes' },
    y: { top: 100, step: 10, label: 'Water (liters)', says: 'water in liters' },
    xUnit: 'minutes',
    yUnit: 'liters',
    flat: 'does the amount of water stay the same',
    down: 'is the tank losing water',
    fastest: 'is the tank filling fastest',
  },
  {
    title: "A graph of a drone's height.",
    thing: "The drone's height",
    x: { top: 20, step: 2, label: 'Time (seconds)', says: 'time in seconds' },
    y: { top: 50, step: 5, label: 'Height (meters)', says: 'height in meters' },
    xUnit: 'seconds',
    yUnit: 'meters',
    flat: 'does the drone hover at one height',
    down: 'is the drone coming down',
    fastest: 'is the drone climbing fastest',
  },
  {
    title: 'A graph of the temperature in a greenhouse.',
    thing: 'The temperature in the greenhouse',
    x: { top: 10, step: 1, label: 'Time (hours)', says: 'time in hours' },
    y: { top: 50, step: 5, label: 'Temperature (°C)', says: 'temperature in degrees Celsius' },
    xUnit: 'hours',
    yUnit: '°C',
    flat: 'does the temperature stay the same',
    down: 'is the temperature falling',
    fastest: 'is the temperature rising fastest',
  },
];
const NAMES = ['P', 'Q', 'R', 'S', 'T'];
const VERB: Record<Kind, string> = { up: 'increases', flat: 'stays the same', down: 'decreases' };
const GOES: Record<Kind, string> = { up: 'goes up', flat: 'is level', down: 'goes down' };

/** Three different wrong strings, the likely mistakes first; null if there aren't three. */
function wrongOf(answer: string, candidates: string[]): [string, string, string] | null {
  const out = [...new Set(candidates)].filter((c) => c !== answer).slice(0, 3);
  return out.length === 3 ? (out as [string, string, string]) : null;
}

type Graph = { s: Situation; kinds: Kind[]; xs: number[]; ys: number[]; figure: CoordinateGridFigure };
/**
 * Four parts, each 2 or 3 squares across, and no two parts in a row the same.
 * Every point stays at least a square inside the grid's top and right edges.
 */
function graph(r: Rng, ok: (kinds: Kind[], rises: number[], widths: number[]) => boolean): Graph {
  for (;;) {
    const s = r.pick(SITUATIONS);
    const kinds = Array.from({ length: 4 }, () => r.pick(['up', 'flat', 'down'] as const));
    if (kinds.some((k, i) => i > 0 && k === kinds[i - 1])) continue;
    const widths = Array.from({ length: 4 }, () => r.int(2, 3));
    if (widths.reduce((a, b) => a + b, 0) > 9) continue;
    const rises = kinds.map((k) => (k === 'flat' ? 0 : (k === 'up' ? 1 : -1) * r.int(2, 5)));
    const start = r.int(0, 9);
    const squares = rises.reduce((ys, rise) => [...ys, ys.at(-1)! + rise], [start]);
    if (squares.some((v) => v < 0 || v > 9) || !ok(kinds, rises, widths)) continue;
    // A point's letter sits up and to the right of it, so a part rising at 45° from it would run through the letter.
    if (rises.some((rise, i) => rise === widths[i])) continue;
    const xs = widths.reduce((acc, w) => [...acc, acc.at(-1)! + w], [0]).map((v) => v * s.x.step);
    const ys = squares.map((v) => v * s.y.step);
    const points = xs.map((x, i) => ({ x, y: ys[i]!, name: NAMES[i]! }));
    return { s, kinds, xs, ys, figure: gridPath(s.title, s.x, s.y, points) };
  }
}
const part = (i: number) => `From ${NAMES[i]} to ${NAMES[i + 1]}`;
const count = (kinds: Kind[], k: Kind) => kinds.filter((x) => x === k).length;

export const gradeEightDescribeGraphsFamilies: ItemFamily[] = [
  {
    ...base,
    id: 'math-8-describe-graphs.which-part',
    dok: 1,
    generate(r): FamilyItem {
      const ask = r.pick(['flat', 'down', 'fastest'] as const);
      const g = graph(r, (kinds, rises, widths) => {
        if (ask !== 'fastest') return count(kinds, ask) === 1;
        const slopes = rises.map((rise, i) => rise / widths[i]!).filter((v) => v > 0).sort((a, b) => b - a);
        return slopes.length >= 2 && slopes[0]! >= 1.5 * slopes[1]!;
      });
      const { s, kinds, xs, ys } = g;
      const rate = (i: number) => (ys[i + 1]! - ys[i]!) / (xs[i + 1]! - xs[i]!);
      const right = ask === 'fastest' ? kinds.reduce((best, k, i) => (k === 'up' && rate(i) > rate(best) ? i : best), kinds.indexOf('up')) : kinds.indexOf(ask);
      const ups = kinds.flatMap((k, i) => (k === 'up' ? [`${NAMES[i]} to ${NAMES[i + 1]} rises ${ys[i + 1]! - ys[i]!} ${s.yUnit} in ${xs[i + 1]! - xs[i]!} ${s.xUnit}`] : []));
      return {
        type: 'multiple_choice',
        prompt: `During which part of the graph ${s[ask]}?`,
        correct: part(right),
        wrong: [0, 1, 2, 3].filter((i) => i !== right).map(part) as [string, string, string],
        explanation:
          ask === 'flat'
            ? `${part(right)} the graph is level: both points are at ${ys[right]} on the y-axis. Every other part goes up or down.`
            : ask === 'down'
              ? `${part(right)} the graph goes down, from ${ys[right]} to ${ys[right + 1]}. Every other part goes up or is level.`
              : `The graph goes up in ${ups.length} parts: ${ups.join('; ')}. ${NAMES[right]} to ${NAMES[right + 1]} is the steepest, so it rises fastest.`,
        hint:
          ask === 'flat'
            ? 'Where the graph is level, the amount isn’t changing.'
            : ask === 'down'
              ? 'Read the graph from left to right. Where does it go down?'
              : 'The steeper a rising part is, the faster the amount grows.',
        figure: g.figure,
      };
    },
  },
  {
    ...base,
    id: 'math-8-describe-graphs.describe',
    generate(r): FamilyItem {
      for (;;) {
        const g = graph(r, () => true);
        const say = (kinds: Kind[]) => `${g.s.thing} ${kinds.map((k) => VERB[k]).join(', then ')}.`;
        const flip = (k: Kind): Kind => (k === 'up' ? 'down' : k === 'down' ? 'up' : 'flat');
        const k = g.kinds;
        const correct = say(k);
        const wrong = wrongOf(correct, [
          say([...k].reverse()),
          say(k.map(flip)),
          say([k[1]!, k[0]!, k[2]!, k[3]!]),
          say([k[0]!, k[1]!, k[3]!, k[2]!]),
          say([k[0]!, k[2]!, k[1]!, k[3]!]),
        ]);
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: 'Which description matches the graph?',
          correct,
          wrong,
          explanation: `Reading from left to right: ${k.map((kind, i) => `from ${NAMES[i]} to ${NAMES[i + 1]} the graph ${GOES[kind]}`).join(', ')}.`,
          hint: 'Read the graph from left to right, one straight part at a time. Does each part go up, stay level or go down?',
          figure: g.figure,
        };
      }
    },
  },
  {
    ...base,
    id: 'math-8-describe-graphs.how-long',
    generate(r): FamilyItem {
      for (;;) {
        const g = graph(r, (kinds) => count(kinds, 'flat') === 1);
        const { s, kinds, xs, ys } = g;
        const i = kinds.indexOf('flat');
        const length = xs[i + 1]! - xs[i]!;
        const others = xs.slice(1).map((x, j) => x - xs[j]!).filter((_, j) => j !== i);
        const wrong = wrongOf(String(length), [xs[i + 1]!, ys[i]!, xs[i]!, ...others].filter((v) => v > 0).map(String));
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `For how many ${s.xUnit} ${s.flat}?`,
          correct: String(length),
          wrong,
          explanation: `The graph is level from ${NAMES[i]}, at ${xs[i]} ${s.xUnit}, to ${NAMES[i + 1]}, at ${xs[i + 1]} ${s.xUnit}. So it stays the same for ${xs[i + 1]} − ${xs[i]} = ${length} ${s.xUnit}.`,
          hint: 'Find the level part of the graph. Read the time where it starts and where it ends.',
          figure: g.figure,
        };
      }
    },
  },
];
