/**
 * Grade 8 linear functions (8.F.A.3), modeling with them (8.F.B.4), volume
 * of cylinders, cones and spheres (8.G.C.9), using a linear model of data
 * (8.SP.A.3) and two-way tables (8.SP.A.4).
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { gcd } from './math-5-fractions.js';
import { withCommas } from './math-4-place-value.js';

const base = { version: 1, gradeLevel: '8', subject: 'math' as const, dok: 1 as const, difficultyTier: 'medium' as const };
const std = (code: string) => `CCSS.MATH.CONTENT.8.${code}`;
const functions = { ...base, skillId: 'math-8-linear-functions', standards: [std('F.A.3')], tags: ['functions', 'linear-functions'] };
const models = { ...base, skillId: 'math-8-linear-models', standards: [std('F.B.4')], tags: ['functions', 'modeling'] };
const volume = { ...base, skillId: 'math-8-cylinders-cones-spheres', standards: [std('G.C.9')], tags: ['volume', 'geometry'] };
const fit = { ...base, skillId: 'math-8-line-of-fit', standards: [std('SP.A.3')], tags: ['statistics', 'linear-models'] };
const tables = { ...base, skillId: 'math-8-two-way-tables', standards: [std('SP.A.4')], tags: ['statistics', 'two-way-tables'] };

/** Three different wrong strings, the likely mistakes first; null if there aren't three. */
function wrongOf(answer: string, candidates: string[]): [string, string, string] | null {
  const out = [...new Set(candidates)].filter((c) => c !== answer).slice(0, 3);
  return out.length === 3 ? (out as [string, string, string]) : null;
}

const minus = (n: number) => (n < 0 ? `−${-n}` : String(n));
const paren = (n: number) => (n < 0 ? `(${minus(n)})` : String(n));
const sign = (n: number) => (n < 0 ? '−' : '+');
/** "3x − 2", "−x + 4", "5x". */
function linear(m: number, b: number, v = 'x'): string {
  const head = m === 1 ? v : m === -1 ? `−${v}` : `${minus(m)}${v}`;
  return b === 0 ? head : `${head} ${sign(b)} ${Math.abs(b)}`;
}
/** "24 − 2t", "24 − t". */
const fromStart = (b: number, m: number, v: string) => `${b} − ${m === 1 ? '' : m}${v}`;
function nonzero(r: Rng, lo: number, hi: number): number {
  for (;;) {
    const n = r.int(lo, hi);
    if (n !== 0) return n;
  }
}
/** A rate in lowest terms: "3", "−3/2". */
function rate(dy: number, dx: number): string {
  const g = gcd(Math.abs(dy), Math.abs(dx));
  const [n, d] = dx < 0 ? [-dy / g, -dx / g] : [dy / g, dx / g];
  return d === 1 ? minus(n) : `${minus(n)}/${d}`;
}
/** Tenths as a decimal: 15 → "1.5", 30 → "3", −25 → "−2.5". */
const tenths = (t: number) => (t % 10 === 0 ? minus(t / 10) : `${t < 0 ? '−' : ''}${withCommas(Math.floor(Math.abs(t) / 10))}.${Math.abs(t) % 10}`);
/** Hundredths as a decimal without trailing zeros: 3768 → "37.68", 15700 → "157". */
const hundredths = (h: number) =>
  h % 100 === 0 ? withCommas(h / 100) : `${withCommas(Math.floor(h / 100))}.${String(h % 100).padStart(2, '0').replace(/0$/, '')}`;

// ---------- 8.F.A.3 ----------

type Straight = { eq: string; expanded?: string };
function straightEquation(r: Rng): Straight {
  switch (r.int(0, 2)) {
    case 0:
      return { eq: `y = ${linear(nonzero(r, -9, 9), nonzero(r, -12, 12))}` };
    case 1: {
      const m = r.int(1, 9);
      const b = r.int(1, 12);
      return { eq: `y = ${fromStart(b, m, 'x')}`, expanded: `y = ${linear(-m, b)}` };
    }
    default: {
      const m = r.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
      const c = nonzero(r, -6, 6);
      return { eq: `y = ${minus(m)}(x ${sign(c)} ${Math.abs(c)})`, expanded: `y = ${linear(m, m * c)}` };
    }
  }
}
const CURVED_EQUATIONS: ((r: Rng) => { eq: string; why: string })[] = [
  (r) => {
    const b = nonzero(r, -9, 9);
    return { eq: `y = x² ${sign(b)} ${Math.abs(b)}`, why: 'x is squared' };
  },
  (r) => {
    const k = r.int(2, 5);
    const b = nonzero(r, -9, 9);
    return { eq: `y = ${k}x² ${sign(b)} ${Math.abs(b)}`, why: 'x is squared' };
  },
  (r) => ({ eq: `y = ${r.int(2, 5)}x³`, why: 'x is cubed' }),
  (r) => ({ eq: `y = ${r.pick([6, 8, 10, 12, 18, 20, 24])}/x`, why: 'x is in the denominator' }),
  (r) => {
    const c = nonzero(r, -6, 6);
    return { eq: `y = x(x ${sign(c)} ${Math.abs(c)})`, why: `x is multiplied by x: it is y = x² ${sign(c)} ${Math.abs(c) === 1 ? '' : Math.abs(c)}x` };
  },
];

type Points = [number, number][];
const showPoints = (p: Points) => p.map(([x, y]) => `(${minus(x)}, ${minus(y)})`).join(', ');
const X_LISTS = [[0, 1, 2, 3], [1, 2, 3, 4], [0, 2, 4, 6], [1, 3, 5, 7], [0, 3, 6, 9], [0, 1, 3, 4], [1, 2, 4, 5], [0, 2, 3, 5], [2, 4, 5, 8]];
function straightPoints(r: Rng): { points: Points; m: number } {
  const m = nonzero(r, -5, 5);
  const b = r.int(-10, 10);
  return { points: r.pick(X_LISTS).map((x) => [x, m * x + b]), m };
}
const CURVED_POINTS: ((r: Rng) => Points)[] = [
  // y goes up by the same amount each time, but x doesn't.
  (r) => {
    const [y0, k] = [r.int(-5, 10), r.int(2, 6)];
    return [1, 2, 4, 8].map((x, i) => [x, y0 + k * i]);
  },
  (r) => {
    const [c, s] = [r.int(-5, 10), r.int(0, 1)];
    return [0, 1, 2, 3].map((x) => [x + s, (x + s) ** 2 + c]);
  },
  (r) => {
    const a = r.int(1, 5);
    return [0, 1, 2, 3].map((x) => [x, a * 2 ** x]);
  },
  (r) => {
    const [y0, d] = [r.int(-5, 20), r.int(1, 5)];
    return [y0, y0 + d, y0 + 2 * d + 1, y0 + 3 * d + 3].map((y, x) => [x, y]);
  },
];

// ---------- 8.F.B.4 ----------

const STORIES = [
  { up: true, story: (a: number, b: number) => `A gym charges a $${a} sign-up fee and $${b} a month.`, ask: 'C, the cost in dollars after m months', y: 'C', x: 'm', each: 'month', a: [20, 80], b: [15, 60] },
  { up: true, story: (a: number, b: number) => `A taxi ride costs $${a} to start and $${b} for each mile.`, ask: 'C, the cost in dollars for d miles', y: 'C', x: 'd', each: 'mile', a: [2, 9], b: [2, 5] },
  { up: true, story: (a: number, b: number) => `Jada has $${a} saved and saves $${b} more each week.`, ask: "S, Jada's savings in dollars after w weeks", y: 'S', x: 'w', each: 'week', a: [10, 90], b: [5, 25] },
  { up: true, story: (a: number, b: number) => `A plant is ${a} cm tall and grows ${b} cm each week.`, ask: 'H, its height in centimeters after w weeks', y: 'H', x: 'w', each: 'week', a: [3, 30], b: [2, 9] },
  { up: false, story: (a: number, b: number) => `A pool holds ${a} liters of water and drains ${b} liters each minute.`, ask: 'W, the liters of water left after t minutes', y: 'W', x: 't', each: 'minute', a: [200, 900], b: [10, 40] },
  { up: false, story: (a: number, b: number) => `A candle is ${a} cm tall and burns down ${b} cm each hour.`, ask: 'H, its height in centimeters after t hours', y: 'H', x: 't', each: 'hour', a: [12, 30], b: [1, 3] },
  { up: false, story: (a: number, b: number) => `Theo has $${a} on a bus card, and each ride costs $${b}.`, ask: 'B, the dollars left on the card after r rides', y: 'B', x: 'r', each: 'ride', a: [20, 50], b: [2, 3] },
];

const MEANINGS = [
  {
    setup: (m: number, b: number) => `A bike rental costs C = ${m}h + ${b} dollars for h hours.`,
    rate: (n: number) => `Each hour adds $${n} to the cost.`,
    start: (n: number) => `The cost at the start, before any hours, is $${n}.`,
    mixed: (n: number, k: number) => `It costs $${n} to rent a bike for ${k} hours.`,
    m: [2, 9], b: [3, 15],
  },
  {
    setup: (m: number, b: number) => `A phone plan costs C = ${m}m + ${b} dollars for m months.`,
    rate: (n: number) => `Each month adds $${n} to the cost.`,
    start: (n: number) => `The cost at the start, before any months, is $${n}.`,
    mixed: (n: number, k: number) => `The plan costs $${n} for ${k} months.`,
    m: [10, 40], b: [20, 60],
  },
  {
    setup: (m: number, b: number) => `A plant's height is H = ${m}w + ${b} centimeters after w weeks.`,
    rate: (n: number) => `Each week adds ${n} cm to the height.`,
    start: (n: number) => `The height at the start, before any weeks, is ${n} cm.`,
    mixed: (n: number, k: number) => `The plant is ${n} cm tall after ${k} weeks.`,
    m: [2, 6], b: [4, 20],
  },
  {
    setup: (m: number, b: number) => `Ana's savings are S = ${m}w + ${b} dollars after w weeks.`,
    rate: (n: number) => `Each week adds $${n} to the savings.`,
    start: (n: number) => `The savings at the start, before any weeks, are $${n}.`,
    mixed: (n: number, k: number) => `Ana has saved $${n} after ${k} weeks.`,
    m: [5, 25], b: [10, 80],
  },
  {
    setup: (m: number, b: number) => `A taxi ride costs C = ${m}d + ${b} dollars for d miles.`,
    rate: (n: number) => `Each mile adds $${n} to the cost.`,
    start: (n: number) => `The cost at the start, before any miles, is $${n}.`,
    mixed: (n: number, k: number) => `A ride of ${k} miles costs $${n}.`,
    m: [2, 5], b: [3, 9],
  },
];

// ---------- 8.G.C.9 ----------

const UNITS = ['cm', 'in', 'ft', 'm'];
const piVolume = (k: number, u: string) => `${withCommas(k)}π ${u}³`;
const sizeOf = (radius: number, byDiameter: boolean, u: string) => (byDiameter ? `diameter of ${2 * radius} ${u}` : `radius of ${radius} ${u}`);
const halfDiameter = (radius: number, u: string) => `The radius is half the diameter: ${2 * radius} ÷ 2 = ${radius} ${u}. `;

// ---------- 8.SP.A.3 ----------

type Fit = {
  about: string;
  slopes: number[]; // in tenths
  b: [number, number];
  x: [number, number];
  unit: string;
  predict: (x: number) => string;
  rate: (n: string, up: boolean) => string;
  start: (n: string) => string;
  difference: (k1: number, k2: number) => string;
};
const FITS: Fit[] = [
  {
    about: 'hours spent studying (x) and test scores (y)',
    slopes: [30, 40, 50, 60], b: [40, 60], x: [1, 8], unit: 'hour',
    predict: (x) => `What score does the model predict for a student who studies ${x} hours?`,
    rate: (n, up) => `Each extra hour of studying goes with about ${n} ${up ? 'more' : 'fewer'} points.`,
    start: (n) => `A student who studies 0 hours is predicted to score about ${n} points.`,
    difference: (k1, k2) => `How many more points does the model predict for ${k2} hours of studying than for ${k1} hours?`,
  },
  {
    about: 'hours of sunlight a day (x) and plant height in centimeters (y)',
    slopes: [15, 20, 25, 30], b: [4, 20], x: [2, 12], unit: 'hour',
    predict: (x) => `What height does the model predict for a plant that gets ${x} hours of sunlight a day?`,
    rate: (n, up) => `Each extra hour of sunlight a day goes with about ${n} cm ${up ? 'more' : 'less'} height.`,
    start: (n) => `A plant that gets 0 hours of sunlight is predicted to be about ${n} cm tall.`,
    difference: (k1, k2) => `How much taller does the model predict a plant will be with ${k2} hours of sunlight a day than with ${k1}?`,
  },
  {
    about: 'days since planting (x) and sunflower height in centimeters (y)',
    slopes: [20, 25, 30, 35], b: [3, 12], x: [5, 25], unit: 'day',
    predict: (x) => `What height does the model predict for a sunflower ${x} days after planting?`,
    rate: (n, up) => `Each extra day goes with about ${n} cm ${up ? 'more' : 'less'} height.`,
    start: (n) => `On the day it is planted, a sunflower is predicted to be about ${n} cm tall.`,
    difference: (k1, k2) => `How much taller does the model predict a sunflower will be ${k2} days after planting than ${k1} days after?`,
  },
  {
    about: 'ticket price in dollars (x) and tickets sold (y)',
    slopes: [-30, -40, -50, -60], b: [120, 200], x: [5, 20], unit: 'dollar',
    predict: (x) => `How many tickets does the model predict will be sold at a price of $${x}?`,
    rate: (n, up) => `Each extra dollar on the price goes with about ${n} ${up ? 'more' : 'fewer'} tickets sold.`,
    start: (n) => `If the tickets were free, the model predicts that about ${n} would be taken.`,
    difference: (k1, k2) => `How many fewer tickets does the model predict will be sold at $${k2} than at $${k1}?`,
  },
  {
    about: 'temperature in degrees Celsius (x) and hot chocolates sold at a café (y)',
    slopes: [-20, -30, -40], b: [50, 90], x: [1, 15], unit: 'degree',
    predict: (x) => `How many hot chocolates does the model predict the café will sell on a ${x} °C day?`,
    rate: (n, up) => `Each degree warmer goes with about ${n} ${up ? 'more' : 'fewer'} hot chocolates sold.`,
    start: (n) => `On a 0 °C day, the café is predicted to sell about ${n} hot chocolates.`,
    difference: (k1, k2) => `How many fewer hot chocolates does the model predict the café will sell on a ${k2} °C day than on a ${k1} °C day?`,
  },
];
function lineOfFit(r: Rng) {
  const c = r.pick(FITS);
  const m10 = r.pick(c.slopes);
  const b = r.int(...c.b);
  return { c, m10, b, intro: `A line of fit for data on ${c.about} is y = ${tenths(m10)}x + ${b}.`, at: (x: number) => m10 * x + 10 * b };
}

// ---------- 8.SP.A.4 ----------

const SURVEYS = [
  { rowQ: 'have a curfew', colQ: 'do chores', rowYes: 'With a curfew', rowNo: 'Without a curfew', notRow: "don't have a curfew", notCol: "don't do chores", colYes: 'do chores', with: 'with a curfew', without: 'without a curfew', others: 'those without one', rowNoun: 'having a curfew', colNoun: 'doing chores' },
  { rowQ: 'have a pet', colQ: 'play a sport', rowYes: 'With a pet', rowNo: 'Without a pet', notRow: "don't have a pet", notCol: "don't play a sport", colYes: 'play a sport', with: 'with a pet', without: 'without a pet', others: 'those without one', rowNoun: 'having a pet', colNoun: 'playing a sport' },
  { rowQ: 'are in the band', colQ: 'take an art class', rowYes: 'In the band', rowNo: 'Not in the band', notRow: "aren't in the band", notCol: "don't take an art class", colYes: 'take art', with: 'in the band', without: 'not in the band', others: 'those not in it', rowNoun: 'being in the band', colNoun: 'taking art' },
  { rowQ: 'own a phone', colQ: 'read every day', rowYes: 'With a phone', rowNo: 'Without a phone', notRow: "don't own a phone", notCol: "don't read every day", colYes: 'read every day', with: 'with a phone', without: 'without a phone', others: 'those without one', rowNoun: 'owning a phone', colNoun: 'reading every day' },
  { rowQ: 'eat breakfast', colQ: 'walk to school', rowYes: 'Eat breakfast', rowNo: 'Skip breakfast', notRow: 'skip breakfast', notCol: "don't walk to school", colYes: 'walk to school', with: 'who eat breakfast', without: 'who skip breakfast', others: 'those who skip it', rowNoun: 'eating breakfast', colNoun: 'walking to school' },
];
type Survey = (typeof SURVEYS)[number];
const tableText = (s: Survey, [a, b, c, d]: number[]) =>
  `A survey asked ${a! + b! + c! + d!} students whether they ${s.rowQ} and whether they ${s.colQ}. ${s.rowYes}: ${a} ${s.colYes}, ${b} don't. ${s.rowNo}: ${c} ${s.colYes}, ${d} don't.`;
// Row totals whose every percent is whole.
const ROW_SIZES = [10, 20, 25, 50];

export const gradeEightFunctionsDataFamilies: ItemFamily[] = [
  {
    ...functions,
    id: 'math-8-linear-functions.which-equation',
    generate(r): FamilyItem {
      const not = r.int(0, 1) === 1;
      const curved = r.shuffle(CURVED_EQUATIONS).slice(0, not ? 1 : 3).map((make) => make(r));
      const straight: Straight[] = [];
      while (straight.length < (not ? 3 : 1)) {
        const s = straightEquation(r);
        if (!straight.some((t) => t.eq === s.eq)) straight.push(s);
      }
      const curvedWhy = curved.map((c) => `In ${c.eq}, ${c.why}.`).join(' ');
      const s0 = straight[0]!;
      return {
        type: 'multiple_choice',
        prompt: `Which equation ${not ? 'does not define' : 'defines'} a linear function?`,
        correct: not ? curved[0]!.eq : s0.eq,
        wrong: (not ? straight.map((s) => s.eq) : curved.map((c) => c.eq)) as [string, string, string],
        explanation: not
          ? `${curvedWhy} So its graph is not a straight line. Each of the others can be written as y = mx + b, so it is linear.`
          : `${s0.expanded ? `${s0.eq} is ${s0.expanded}, which` : s0.eq} has the form y = mx + b, so its graph is a straight line. ${curvedWhy}`,
        hint: 'A linear function can be written as y = mx + b. Multiply out any brackets, then look for x², x³ or x in a denominator.',
      };
    },
  },
  {
    ...functions,
    id: 'math-8-linear-functions.which-points',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const not = r.int(0, 1) === 1;
        const kinds = r.shuffle(CURVED_POINTS);
        const curved = kinds.slice(0, not ? 1 : 3).map((make) => make(r));
        const straight = Array.from({ length: not ? 3 : 1 }, () => straightPoints(r));
        const all = [...curved, ...straight.map((s) => s.points)].map(showPoints);
        if (new Set(all).size !== 4) continue;
        const c0 = curved[0]!;
        const s0 = straight[0]!;
        const [[x0, y0], [x1, y1], [x2, y2]] = c0 as [[number, number], [number, number], [number, number]];
        return {
          type: 'multiple_choice',
          prompt: `Which list of (x, y) pairs could ${not ? 'not ' : ''}come from a linear function?`,
          correct: not ? showPoints(c0) : showPoints(s0.points),
          wrong: (not ? straight.map((s) => showPoints(s.points)) : curved.map(showPoints)) as [string, string, string],
          explanation: not
            ? `In ${showPoints(c0)}, the rate of change is ${rate(y1 - y0, x1 - x0)} from the first pair to the second but ${rate(y2 - y1, x2 - x1)} from the second to the third, so the points are not on one straight line. In each other list the rate of change stays the same.`
            : `In ${showPoints(s0.points)}, the rate of change, (change in y) ÷ (change in x), is ${minus(s0.m)} between every two neighboring pairs, so the points are on one straight line. In each other list it changes somewhere.`,
          hint: 'For each list, divide the change in y by the change in x between neighboring pairs. Is it always the same?',
        };
      }
    },
  },
  {
    ...functions,
    id: 'math-8-linear-functions.slope-intercept',
    generate(r): FamilyItem {
      const say = ([s, i]: [number, number]) => `Slope ${minus(s)}, y-intercept ${minus(i)}`;
      for (;;) {
        const form = r.int(0, 2);
        let eq: string;
        let m: number;
        let b: number;
        let candidates: [number, number][];
        let why: string;
        if (form === 0) {
          m = nonzero(r, -9, 9);
          b = nonzero(r, -12, 12);
          if (Math.abs(m) === Math.abs(b)) continue;
          eq = `y = ${linear(m, b)}`;
          candidates = [[b, m], [m, -b], [-m, b], [-m, -b]];
          why = `In y = mx + b, m is the slope and b is the y-intercept. Here m = ${minus(m)} and b = ${minus(b)}.`;
        } else if (form === 1) {
          const k = r.int(1, 9);
          b = r.int(1, 12);
          if (k === b) continue;
          m = -k;
          eq = `y = ${fromStart(b, k, 'x')}`;
          candidates = [[b, m], [k, b], [b, k], [m, -b]];
          why = `${eq} is the same as y = ${linear(m, b)}, so the slope is ${minus(m)} and the y-intercept is ${b}.`;
        } else {
          m = r.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
          const c = nonzero(r, -6, 6);
          if (c === m) continue;
          b = m * c;
          eq = `y = ${minus(m)}(x ${sign(c)} ${Math.abs(c)})`;
          candidates = [[m, c], [c, m], [m, m + c], [-m, b], [-m, -b]];
          why = `Multiplied out, ${eq} is y = ${linear(m, b)}, so the slope is ${minus(m)} and the y-intercept is ${minus(b)}.`;
        }
        const wrong = wrongOf(say([m, b]), candidates.map(say));
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `The graph of ${eq} is a straight line. What are its slope and y-intercept?`,
          correct: say([m, b]),
          wrong,
          explanation: why,
          hint: 'Write the equation in the form y = mx + b. Which number multiplies x, and which is added on its own?',
        };
      }
    },
  },
  {
    ...models,
    id: 'math-8-linear-models.two-points',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const m = nonzero(r, -6, 6);
        const b = nonzero(r, -15, 15);
        const x1 = r.int(1, 4);
        const dx = r.int(1, 4);
        const x2 = x1 + dx;
        const [y1, y2] = [m * x1 + b, m * x2 + b];
        const dy = y2 - y1;
        const eq = (s: number, i: number) => (Math.abs(i) > 99 ? '' : `y = ${linear(s, i)}`);
        const correct = eq(m, b);
        const wrong = wrongOf(correct, [eq(dy, y1 - dy * x1), eq(m, y1), eq(b, m), eq(-m, b), eq(m, -b)].filter(Boolean));
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `A linear function has y = ${minus(y1)} when x = ${x1}, and y = ${minus(y2)} when x = ${x2}. Which equation gives the function?`,
          correct,
          wrong,
          explanation: `The rate of change is (${minus(y2)} − ${paren(y1)}) ÷ (${x2} − ${x1}) = ${minus(dy)} ÷ ${dx} = ${minus(m)}. At x = 0, y = ${minus(y1)} − ${paren(m)} × ${x1} = ${minus(b)}. So the function is ${correct}.`,
          hint: 'First find the rate of change: the change in y divided by the change in x. Then work back to x = 0.',
        };
      }
    },
  },
  {
    ...models,
    id: 'math-8-linear-models.story',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const s = r.pick(STORIES);
        const a = s.a[0] === 200 ? r.int(4, 18) * 50 : r.int(s.a[0]!, s.a[1]!);
        const b = r.int(s.b[0]!, s.b[1]!);
        if (a === b) continue;
        const { x, y } = s;
        const correct = s.up ? `${y} = ${linear(b, a, x)}` : `${y} = ${fromStart(a, b, x)}`;
        const candidates = s.up
          ? [`${y} = ${linear(a, b, x)}`, `${y} = ${a + b}${x}`, `${y} = ${b}(${x} + ${a})`, `${y} = ${linear(b, -a, x)}`]
          : [`${y} = ${fromStart(b, a, x)}`, `${y} = ${linear(b, a, x)}`, `${y} = ${linear(a, -b, x)}`, `${y} = ${a - b}${x}`];
        const wrong = wrongOf(correct, candidates);
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `${s.story(a, b)} Which equation gives ${s.ask}?`,
          correct,
          wrong,
          explanation: `${y} starts at ${a} when ${x} = 0, and goes ${s.up ? 'up' : 'down'} by ${b} for each ${s.each}. So ${correct}.`,
          hint: `What is ${y} when ${x} = 0? How much does ${y} change each time ${x} goes up by 1?`,
        };
      }
    },
  },
  {
    ...models,
    id: 'math-8-linear-models.from-table',
    dok: 2,
    generate(r): FamilyItem {
      const say = (k: number, i: number) => `Rate of change ${minus(k)}, initial value ${minus(i)}`;
      for (;;) {
        const m = nonzero(r, -6, 6);
        const b = nonzero(r, -20, 20);
        const step = r.int(2, 3);
        const x0 = r.int(1, 4);
        const points: Points = [0, 1, 2, 3].map((i) => [x0 + i * step, m * (x0 + i * step) + b]);
        const y0 = points[0]![1];
        const correct = say(m, b);
        const wrong = wrongOf(correct, [say(m * step, b), say(m, y0), say(m * step, y0), say(b, m), say(-m, b)]);
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `A linear function has these (x, y) pairs: ${showPoints(points)}. What are its rate of change and initial value?`,
          correct,
          wrong,
          explanation: `From one pair to the next, x goes up ${step} and y changes by ${minus(m * step)}, so the rate of change is ${minus(m * step)} ÷ ${step} = ${minus(m)}. The initial value is y when x = 0: ${minus(y0)} − ${paren(m)} × ${x0} = ${minus(b)}.`,
          hint: 'How much does y change when x goes up by 1? Then work back from the first pair to x = 0.',
        };
      }
    },
  },
  {
    ...models,
    id: 'math-8-linear-models.meaning',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const c = r.pick(MEANINGS);
        const m = r.int(c.m[0]!, c.m[1]!);
        const b = r.int(c.b[0]!, c.b[1]!);
        if (m === b) continue;
        const askRate = r.int(0, 1) === 0;
        const n = askRate ? m : b;
        const correct = askRate ? c.rate(m) : c.start(b);
        const wrong = (askRate ? [c.start(m), c.rate(b), c.mixed(m, b)] : [c.rate(b), c.start(m), c.mixed(b, m)]) as [string, string, string];
        return {
          type: 'multiple_choice',
          prompt: `${c.setup(m, b)} What does the ${n} tell you?`,
          correct,
          wrong,
          explanation: askRate
            ? `${m} multiplies the number of ${c.rate(1).split(' ')[1]}s, so it is the rate of change: ${correct.charAt(0).toLowerCase()}${correct.slice(1)}`
            : `${b} is added on its own, so it is the initial value, the amount when the variable is 0. ${correct}`,
          hint: 'Which number is multiplied by the variable, and which is added on its own?',
        };
      }
    },
  },
  {
    ...volume,
    id: 'math-8-cylinders-cones-spheres.cylinder',
    generate(r): FamilyItem {
      const u = r.pick(UNITS);
      const approx = r.int(0, 3) === 0;
      const radius = approx ? r.int(2, 5) : r.int(2, 9);
      const h = r.int(2, 12);
      const byDiameter = r.int(0, 2) === 0;
      const k = radius * radius * h;
      const show = (n: number) => (approx ? `${hundredths(314 * n)} ${u}³` : piVolume(n, u));
      const ks = [radius * h, 2 * radius * h, byDiameter ? 4 * k : 2 * k, 2 * k, 3 * k];
      const correct = show(k);
      return {
        type: 'multiple_choice',
        prompt: `A cylinder has a ${sizeOf(radius, byDiameter, u)} and a height of ${h} ${u}. What is its volume, ${approx ? 'using 3.14 for π' : 'in terms of π'}?`,
        correct,
        wrong: wrongOf(correct, [...(approx ? [`${withCommas(k)} ${u}³`] : []), ...ks.map(show)])!,
        explanation: `${byDiameter ? halfDiameter(radius, u) : ''}V = πr²h = π × ${radius}² × ${h} = ${approx ? `${withCommas(k)}π ≈ 3.14 × ${withCommas(k)} = ${correct}` : correct}.`,
        hint: 'The volume of a cylinder is πr²h. Is the number given the radius or the diameter?',
      };
    },
  },
  {
    ...volume,
    id: 'math-8-cylinders-cones-spheres.cone',
    generate(r): FamilyItem {
      for (;;) {
        const u = r.pick(UNITS);
        const approx = r.int(0, 3) === 0;
        const radius = approx ? r.int(2, 6) : r.int(2, 9);
        const h = r.int(2, 15);
        if ((radius * radius * h) % 3 !== 0) continue;
        const byDiameter = r.int(0, 2) === 0;
        const k = (radius * radius * h) / 3;
        const show = (n: number) => (approx ? `${hundredths(314 * n)} ${u}³` : piVolume(n, u));
        const half = (radius * radius * h) % 2 === 0 ? [(radius * radius * h) / 2] : [];
        const ks = [3 * k, byDiameter ? 4 * k : radius * h, ...half, radius * h, 2 * k];
        const correct = show(k);
        const wrong = wrongOf(correct, [...(approx ? [`${withCommas(k)} ${u}³`] : []), ...ks.map(show)]);
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `A cone has a ${sizeOf(radius, byDiameter, u)} and a height of ${h} ${u}. What is its volume, ${approx ? 'using 3.14 for π' : 'in terms of π'}?`,
          correct,
          wrong,
          explanation: `${byDiameter ? halfDiameter(radius, u) : ''}V = (1/3)πr²h = (1/3) × π × ${radius}² × ${h} = ${approx ? `${withCommas(k)}π ≈ 3.14 × ${withCommas(k)} = ${correct}` : correct}.`,
          hint: 'A cone holds a third of a cylinder with the same radius and height. Is the number given the radius or the diameter?',
        };
      }
    },
  },
  {
    ...volume,
    id: 'math-8-cylinders-cones-spheres.sphere',
    generate(r): FamilyItem {
      const u = r.pick(UNITS);
      const radius = r.pick([3, 6, 9, 12]);
      const byDiameter = r.int(0, 1) === 0;
      const half = r.int(0, 2) === 0;
      const whole = (4 * radius ** 3) / 3;
      const k = half ? whole / 2 : whole;
      const ks = half
        ? [whole, 2 * radius ** 3, byDiameter ? (2 * (2 * radius) ** 3) / 3 : 2 * radius * radius, radius ** 3]
        : [4 * radius ** 3, 4 * radius * radius, byDiameter ? (4 * (2 * radius) ** 3) / 3 : radius ** 3, (4 * radius * radius) / 3];
      const correct = piVolume(k, u);
      return {
        type: 'multiple_choice',
        prompt: half
          ? `A solid dome is half of a sphere with a ${sizeOf(radius, byDiameter, u)}. What is the dome's volume, in terms of π?`
          : `A sphere has a ${sizeOf(radius, byDiameter, u)}. What is its volume, in terms of π?`,
        correct,
        wrong: wrongOf(correct, ks.map((n) => piVolume(n, u)))!,
        explanation: `${byDiameter ? halfDiameter(radius, u) : ''}V = (4/3)πr³ = (4/3) × π × ${radius}³ = ${piVolume(whole, u)}${half ? `. Half of that is ${correct}` : ''}.`,
        hint: 'The volume of a sphere is (4/3)πr³. Is the number given the radius or the diameter?',
      };
    },
  },
  {
    ...volume,
    id: 'math-8-cylinders-cones-spheres.height',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const u = r.pick(UNITS);
        const cone = r.int(0, 1) === 0;
        const radius = r.int(2, 8);
        const h = r.int(2, 12);
        if (cone && (radius * radius * h) % 3 !== 0) continue;
        const k = cone ? (radius * radius * h) / 3 : radius * radius * h;
        const show = (n: number) => `${n} ${u}`;
        const ks = cone
          ? [...(h % 3 === 0 ? [h / 3] : []), radius * h, ...(k % radius === 0 ? [k / radius] : []), 2 * h, h + 3]
          : [radius * h, 3 * h, ...(h % 3 === 0 ? [h / 3] : []), 2 * h, h + 2];
        const wrong = wrongOf(show(h), ks.map(show));
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `A ${cone ? 'cone' : 'cylinder'} has a volume of ${piVolume(k, u)} and a radius of ${radius} ${u}. What is its height?`,
          correct: show(h),
          wrong,
          explanation: cone
            ? `V = (1/3)πr²h, so ${k}π = (1/3) × π × ${radius}² × h. Multiply by 3: ${3 * k} = ${radius * radius}h, so h = ${3 * k} ÷ ${radius * radius} = ${h} ${u}.`
            : `V = πr²h, so ${k}π = π × ${radius}² × h, which is ${k} = ${radius * radius}h. So h = ${k} ÷ ${radius * radius} = ${h} ${u}.`,
          hint: `Write the volume formula with the numbers you know, then solve for h.`,
        };
      }
    },
  },
  {
    ...volume,
    id: 'math-8-cylinders-cones-spheres.compare',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const unit = r.pick(['mL', 'cm³', 'in³']);
        const kind = r.int(0, 3);
        const n = r.int(4, 90) * (kind < 2 ? 3 : 1);
        const sphere = kind >= 2;
        // The cylinder holds 3 parts; a cone with its radius and height holds 1, a sphere that fits inside it 2.
        const part = sphere ? 2 : 1;
        const givenCylinder = kind % 2 === 0;
        const given = givenCylinder ? (sphere ? 3 * n : n) : (sphere ? 2 * n : n);
        const cylinder = givenCylinder ? given : (given / part) * 3;
        const answer = givenCylinder ? (cylinder / 3) * part : cylinder;
        if (!Number.isInteger(cylinder) || !Number.isInteger(answer) || cylinder > 900) continue;
        const other = sphere ? 'sphere' : 'cone';
        const setup = sphere
          ? 'A sphere fits exactly inside a cylinder: they have the same radius, and the cylinder is as tall as the sphere is wide.'
          : 'A cone and a cylinder have the same radius and the same height.';
        const candidates = givenCylinder
          ? [3 * given, given, sphere ? cylinder / 3 : (2 * cylinder) / 3, given / 2, 4 * (cylinder / 3)]
          : [given / 3, given, 2 * given, (given * 4) / 3, 6 * given];
        const show = (v: number) => `${withCommas(v)} ${unit}`;
        const wrong = wrongOf(show(answer), candidates.filter((v) => Number.isInteger(v) && v > 0).map(show));
        if (!wrong) continue;
        const why = sphere
          ? 'A sphere of radius r holds (4/3)πr³, and the cylinder around it holds πr² × 2r = 2πr³, so the sphere holds two-thirds of the cylinder.'
          : 'A cone holds (1/3)πr²h and a cylinder with the same radius and height holds πr²h, so the cone holds a third of the cylinder.';
        return {
          type: 'multiple_choice',
          prompt: `${setup} The ${givenCylinder ? 'cylinder' : other} holds ${show(given)}. How much does the ${givenCylinder ? other : 'cylinder'} hold?`,
          correct: show(answer),
          wrong,
          explanation: `${why} ${givenCylinder ? `${sphere ? `(2/3) × ${given}` : `${given} ÷ 3`} = ${answer}` : `${sphere ? `${given} × 3/2` : `${given} × 3`} = ${answer}`} ${unit}.`,
          hint: sphere ? 'Compare (4/3)πr³ with the cylinder’s πr² × 2r.' : 'Compare (1/3)πr²h with πr²h.',
        };
      }
    },
  },
  {
    ...fit,
    id: 'math-8-line-of-fit.predict',
    generate(r): FamilyItem {
      for (;;) {
        const { c, m10, b, intro, at } = lineOfFit(r);
        const x = r.int(...c.x);
        const y = at(x);
        if (y <= 0) continue;
        const correct = tenths(y);
        const wrong = wrongOf(correct, [m10 * x, 10 * (b + x), m10 + 10 * b, at(x + 1), at(x - 1)].filter((v) => v > 0).map(tenths));
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `${intro} ${c.predict(x)}`,
          correct,
          wrong,
          explanation: `Put x = ${x} into the model: y = ${tenths(m10)} × ${x} + ${b} = ${tenths(m10 * x)} + ${b} = ${correct}.`,
          hint: 'Replace x in the equation with the number given, then work out y.',
        };
      }
    },
  },
  {
    ...fit,
    id: 'math-8-line-of-fit.meaning',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const { c, m10, b, intro } = lineOfFit(r);
        const up = m10 > 0;
        const slope = tenths(Math.abs(m10));
        if (slope === String(b)) continue;
        const askSlope = r.int(0, 1) === 0;
        const correct = askSlope ? c.rate(slope, up) : c.start(String(b));
        const wrong = (askSlope ? [c.rate(slope, !up), c.start(slope), c.rate(String(b), up)] : [c.rate(String(b), up), c.start(slope), c.rate(slope, !up)]) as [string, string, string];
        return {
          type: 'multiple_choice',
          prompt: `${intro} What does the ${askSlope ? tenths(m10) : b} tell you?`,
          correct,
          wrong,
          explanation: askSlope
            ? `${tenths(m10)} is the slope: the predicted change in y for each 1 that x goes up. ${correct}`
            : `${b} is the y-intercept: the predicted y when x is 0. ${correct}`,
          hint: 'The slope is the predicted change in y for each 1 that x goes up. The y-intercept is the predicted y when x is 0.',
        };
      }
    },
  },
  {
    ...fit,
    id: 'math-8-line-of-fit.difference',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const { c, m10, intro, at } = lineOfFit(r);
        const k1 = r.int(c.x[0], c.x[1] - 1);
        const k2 = r.int(k1 + 1, c.x[1]);
        if (at(k2) <= 0) continue;
        const d = Math.abs(m10) * (k2 - k1);
        const correct = tenths(d);
        const wrong = wrongOf(correct, [Math.abs(at(k2)), Math.abs(m10) * k2, 10 * (k2 - k1), Math.abs(m10) * (k2 - k1 + 1)].map(tenths));
        if (!wrong) continue;
        return {
          type: 'multiple_choice',
          prompt: `${intro} ${c.difference(k1, k2)}`,
          correct,
          wrong,
          explanation: `The slope is ${tenths(m10)}, so each extra ${c.unit} changes the prediction by ${tenths(Math.abs(m10))}. From ${k1} to ${k2} is ${k2 - k1} more, so the difference is ${k2 - k1} × ${tenths(Math.abs(m10))} = ${correct}.`,
          hint: 'You don’t need either prediction. How much does the prediction change for each 1 that x goes up?',
        };
      }
    },
  },
  {
    ...tables,
    id: 'math-8-two-way-tables.complete',
    generate(r): FamilyItem {
      for (;;) {
        const s = r.pick(SURVEYS);
        const [r1, r2] = [r.int(15, 40), r.int(15, 40)];
        const [a, c] = [r.int(3, r1 - 3), r.int(3, r2 - 3)];
        const cells = [a, r1 - a, c, r2 - c] as const;
        const [, b, , d] = cells;
        const n = r1 + r2;
        const c1 = a + c;
        const target = r.int(1, 3);
        const answer = cells[target]!;
        const who = [`${s.rowQ} and ${s.colQ}`, `${s.rowQ} and ${s.notCol}`, `${s.notRow} and ${s.colQ}`, `${s.notRow} and ${s.notCol}`][target]!;
        const wrong = wrongOf(String(answer), [...cells.filter((_, i) => i !== target), r2, n - c1, n - a].map(String));
        if (!wrong) continue;
        const steps = [
          `${r1} ${s.rowQ} and ${a} of them ${s.colQ}, so ${r1} − ${a} = ${b} ${s.rowQ} and ${s.notCol}.`,
          `${c1} ${s.colQ} in all, so ${c1} − ${a} = ${c} ${s.notRow} and ${s.colQ}.`,
          `${n} − ${r1} = ${r2} ${s.notRow}, so ${r2} − ${c} = ${d} ${s.notRow} and ${s.notCol}.`,
        ];
        return {
          type: 'multiple_choice',
          prompt: `A survey asked ${n} students whether they ${s.rowQ} and whether they ${s.colQ}. ${r1} ${s.rowQ}. ${c1} ${s.colQ}. ${a} ${s.rowQ} and ${s.colQ}. How many students ${who}?`,
          correct: String(answer),
          wrong,
          explanation: (target === 1 ? steps.slice(0, 1) : target === 2 ? steps.slice(1, 2) : steps.slice(1)).join(' '),
          hint: 'Make a two-way table with a row for each answer to the first question and a column for each answer to the second. Fill in what you know first.',
        };
      }
    },
  },
  {
    ...tables,
    id: 'math-8-two-way-tables.percent',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const s = r.pick(SURVEYS);
        const [r1, r2] = [r.pick(ROW_SIZES), r.pick(ROW_SIZES)];
        const [a, c] = [r.int(2, r1 - 2), r.int(2, r2 - 2)];
        const cells = [a, r1 - a, c, r2 - c];
        const n = r1 + r2;
        const row = r.int(0, 1);
        const col = r.int(0, 1);
        const cell = cells[2 * row + col]!;
        const size = row === 0 ? r1 : r2;
        const p = (cell * 100) / size;
        const otherRow = (cells[2 * (1 - row) + col]! * 100) / (row === 0 ? r2 : r1);
        const ofAll = (cell * 100) / n;
        const correct = `${p}%`;
        const wrong = wrongOf(correct, [100 - p, ...(Number.isInteger(ofAll) ? [ofAll] : []), otherRow, cell, p + 10, p - 10].filter((v) => v > 0 && v < 100).map((v) => `${v}%`));
        if (!wrong) continue;
        const who = row === 0 ? s.with : s.without;
        const what = col === 0 ? s.colQ : s.notCol;
        return {
          type: 'multiple_choice',
          prompt: `${tableText(s, cells)} What percent of the students ${who} ${what}?`,
          correct,
          wrong,
          explanation: `There are ${cells[2 * row]} + ${cells[2 * row + 1]} = ${size} students ${who}, and ${cell} of them ${what}. ${cell} out of ${size} is ${p}%.`,
          hint: `Divide by the number of students ${who}, not by everyone in the survey.`,
        };
      }
    },
  },
  {
    ...tables,
    id: 'math-8-two-way-tables.association',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const s = r.pick(SURVEYS);
        const [r1, r2] = [r.pick(ROW_SIZES), r.pick(ROW_SIZES)];
        if (r1 === r2) continue;
        const a = r.int(2, r1 - 2);
        const p1 = (a * 100) / r1;
        const linked = r.int(0, 1) === 0;
        const c = linked ? r.int(2, r2 - 2) : (p1 * r2) / 100;
        const p2 = (c * 100) / r2;
        if (!Number.isInteger(c) || c < 2 || r2 - c < 2 || p1 === 50) continue;
        if (linked ? Math.abs(p1 - p2) < 20 : p1 !== p2) continue;
        const percents = (yes: boolean, x: number, y: number) => `${yes ? 'Yes' : 'No'}: ${x}% of students ${s.with} ${s.colQ}, against ${y}% of ${s.others}.`;
        const counts = (yes: boolean) => `${yes ? 'Yes' : 'No'}: ${a} students ${s.with} ${s.colQ}, against ${c} of ${s.others}.`;
        const correct = percents(linked, p1, p2);
        const wrong = (linked ? [percents(false, p1, p2), counts(false), percents(true, p2, p1)] : [counts(true), percents(true, p1, p1), percents(true, p1, 100 - p1)]) as [string, string, string];
        return {
          type: 'multiple_choice',
          prompt: `${tableText(s, [a, r1 - a, c, r2 - c])} Is there an association between ${s.rowNoun} and ${s.colNoun}?`,
          correct,
          wrong,
          explanation: `The rows have different numbers of students, so compare percents, not counts. ${a} of ${r1} students ${s.with} ${s.colQ}: ${p1}%. ${c} of ${r2} students ${s.without} do: ${p2}%. ${linked ? `${p1}% and ${p2}% are far apart, so there is an association.` : `The percents are the same, so there is no association, even though ${a} and ${c} are different counts.`}`,
          hint: 'The rows have different totals. Find a percent for each row, then compare the percents.',
        };
      }
    },
  },
];
