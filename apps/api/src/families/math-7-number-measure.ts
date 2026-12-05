/**
 * Grade 7 number and measurement: unit rates from fractions (7.RP.A.1), word
 * problems with signed decimals (7.NS.A.3), multi-step problems in mixed forms
 * (7.EE.B.3), scale drawings (7.G.A.1), and area, volume and surface area
 * (7.G.B.6). Every family is multiple choice. Amounts are whole numbers of
 * hundredths (cents for money) or fractions, so every answer is exact.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { gcd, show, simplest, type Frac } from './math-5-fractions.js';
import { withCommas } from './math-4-place-value.js';

const base = { version: 1, gradeLevel: '7', subject: 'math' as const, dok: 2 as const, difficultyTier: 'medium' as const };
const std = (code: string) => `CCSS.MATH.CONTENT.7.${code}`;
const NAMES = ['Ana', 'Ben', 'Kai', 'Lena', 'Max', 'Priya', 'Omar', 'Zoe', 'Theo', 'Ivy', 'Sam', 'Mia'];

const sign = (n: number) => (n < 0 ? '−' : '');
/** Hundredths written as a decimal with "−": −350 → "−3.5", 825 → "8.25". */
function hundredths(h: number): string {
  const a = Math.abs(h);
  const rest = a % 100;
  return `${sign(h)}${Math.floor(a / 100)}${rest ? `.${String(rest).padStart(2, '0').replace(/0$/, '')}` : ''}`;
}
/** Cents as money: −750 → "−$7.50", 204000 → "$2,040.00". */
const money = (cents: number) => `${sign(cents)}$${withCommas(Math.floor(Math.abs(cents) / 100))}.${String(Math.abs(cents) % 100).padStart(2, '0')}`;

const times = ([a, b]: Frac, [c, d]: Frac): Frac => simplest([a * c, b * d]);
const over = ([a, b]: Frac, [c, d]: Frac): Frac => simplest([a * d, b * c]);
const add = ([a, b]: Frac, [c, d]: Frac): Frac => simplest([a * d + c * b, b * d]);
const whole = (n: number): Frac => [n, 1];
const frac = ([n, d]: Frac) => `${n}/${d}`;
/** "× 4" or "× 4/3": multiplying by the reciprocal. */
const byReciprocal = ([n, d]: Frac) => (n === 1 ? `× ${d}` : `× ${d}/${n}`);

/** The first three choices that differ from the answer and from each other; the likely mistakes come first. */
function threeWrong(answer: string, candidates: string[]): [string, string, string] {
  const out = [...new Set(candidates)].filter((c) => c !== answer).slice(0, 3);
  if (out.length < 3) throw new Error(`only ${out.length} wrong choices for ${answer}`);
  return out as [string, string, string];
}

function properFraction(r: Rng, dens: number[]): Frac {
  for (;;) {
    const d = r.pick(dens);
    const n = r.int(1, d - 1);
    if (gcd(n, d) === 1) return [n, d];
  }
}

/** An amount and a time, both proper fractions, whose unit rate is from lo to hi, not 1, with a denominator of at most 4. */
function fractionRate(r: Rng, lo: number, hi: number): { q: Frac; t: Frac; rate: Frac } {
  for (;;) {
    const q = properFraction(r, [2, 3, 4, 5, 6, 8]);
    const t = properFraction(r, [2, 3, 4, 5, 6, 8]);
    const rate = over(q, t);
    if (rate[0] !== rate[1] && rate[1] <= 4 && rate[0] >= lo * rate[1] && rate[0] <= hi * rate[1]) return { q, t, rate };
  }
}

const RATE_STORIES = [
  { max: 4, unit: 'miles per hour', text: (n: string, q: string, t: string) => `${n} walks ${q} mile in each ${t} hour. How many miles does ${n} walk in 1 hour?` },
  { max: 3, unit: 'walls per hour', text: (n: string, q: string, t: string) => `${n} paints ${q} of a wall in ${t} hour. At that rate, how many walls can ${n} paint in 1 hour?` },
  { max: 3, unit: 'acres per hour', text: (n: string, q: string, t: string) => `${n} mows ${q} acre of grass in ${t} hour. At that rate, how many acres can ${n} mow in 1 hour?` },
  { max: 6, unit: 'cups per batch', text: (_: string, q: string, t: string) => `A recipe uses ${q} cup of sugar for ${t} of a batch. How many cups of sugar does 1 whole batch use?` },
];

const SPEEDS = [
  { verb: 'walks', lo: 2, hi: 4 },
  { verb: 'jogs', lo: 4, hi: 7 },
  { verb: 'swims', lo: 1, hi: 3 },
];

const FOODS = ['cheese', 'grapes', 'coffee beans', 'almonds', 'cherries', 'turkey'];

const unitRates = { ...base, skillId: 'math-7-unit-rates-fractions', standards: [std('RP.A.1')], tags: ['ratios', 'unit-rate', 'fractions'] };
const rationalStories = { ...base, skillId: 'math-7-rational-word-problems', standards: [std('NS.A.3')], tags: ['rational-numbers', 'word-problems'] };
const multiStep = { ...base, skillId: 'math-7-multi-step-rational', standards: [std('EE.B.3')], tags: ['rational-numbers', 'multi-step'] };
const scale = { ...base, skillId: 'math-7-scale-drawings', standards: [std('G.A.1')], tags: ['geometry', 'scale-drawings'] };
const measure = { ...base, skillId: 'math-7-area-volume-surface', standards: [std('G.B.6')], tags: ['geometry', 'area', 'volume', 'surface-area'] };

export const gradeSevenNumberMeasureFamilies: ItemFamily[] = [
  {
    ...unitRates,
    id: 'math-7-unit-rates-fractions.complex-fraction',
    dok: 1,
    generate(r): FamilyItem {
      const story = r.pick(RATE_STORIES);
      const { q, t, rate } = fractionRate(r, 1, story.max);
      const n = r.pick(NAMES);
      return {
        type: 'multiple_choice',
        prompt: story.text(n, frac(q), frac(t)),
        correct: show(rate),
        wrong: threeWrong(show(rate), [show(times(q, t)), show(over(t, q)), show(add(q, t)), show(add(rate, whole(1))), show(add(rate, [1, 2]))]),
        explanation: `The unit rate is the complex fraction (${frac(q)})/(${frac(t)}). ${frac(q)} ÷ ${frac(t)} = ${frac(q)} ${byReciprocal(t)} = ${show(rate)}, so it is ${show(rate)} ${story.unit}.`,
        hint: `Divide the amount by the time it takes: ${frac(q)} ÷ ${frac(t)}. To divide by a fraction, multiply by its reciprocal.`,
      };
    },
  },
  {
    ...unitRates,
    id: 'math-7-unit-rates-fractions.compare',
    generate(r): FamilyItem {
      const speed = r.pick(SPEEDS);
      const [a, b] = r.shuffle(NAMES).slice(0, 2) as [string, string];
      const first = fractionRate(r, speed.lo, speed.hi);
      let second = fractionRate(r, speed.lo, speed.hi);
      while (show(second.rate) === show(first.rate)) second = fractionRate(r, speed.lo, speed.hi);
      const [fast, slow] = first.rate[0] * second.rate[1] > second.rate[0] * first.rate[1] ? [[a, first], [b, second]] as const : [[b, second], [a, first]] as const;
      const said = (who: string, x: Frac) => `${who}, ${show(x)}`;
      const correct = said(fast[0], fast[1].rate);
      return {
        type: 'multiple_choice',
        prompt: `${a} ${speed.verb} ${frac(first.q)} mile in ${frac(first.t)} hour. ${b} ${speed.verb} ${frac(second.q)} mile in ${frac(second.t)} hour. Who ${speed.verb} faster, and what is that person's speed in miles per hour?`,
        correct,
        wrong: threeWrong(correct, [said(slow[0], slow[1].rate), said(fast[0], times(fast[1].q, fast[1].t)), said(slow[0], times(slow[1].q, slow[1].t))]),
        explanation: `${a}: ${frac(first.q)} ÷ ${frac(first.t)} = ${show(first.rate)} miles per hour. ${b}: ${frac(second.q)} ÷ ${frac(second.t)} = ${show(second.rate)} miles per hour. ${show(fast[1].rate)} is more than ${show(slow[1].rate)}, so ${fast[0]} is faster.`,
        hint: 'Find each person’s unit rate: miles divided by hours. Then compare the two rates.',
      };
    },
  },
  {
    ...unitRates,
    id: 'math-7-unit-rates-fractions.price-per-pound',
    dok: 1,
    generate(r): FamilyItem {
      for (;;) {
        const w = properFraction(r, [2, 3, 4, 5, 8]);
        const rate = r.int(4, 24) * 100;
        if ((rate * w[0]) % w[1] !== 0) continue;
        const price = (rate * w[0]) / w[1];
        const mistakes = [(price * w[0]) / w[1], price / w[0], price * w[1]].filter(Number.isInteger);
        const n = r.pick(NAMES);
        const food = r.pick(FOODS);
        return {
          type: 'multiple_choice',
          prompt: `${n} buys ${frac(w)} pound of ${food} for ${money(price)}. What is the price per pound?`,
          correct: money(rate),
          wrong: threeWrong(money(rate), [...mistakes, rate + 100, rate * 2, rate - 100].map(money)),
          explanation: `Price per pound = ${money(price)} ÷ ${frac(w)} = ${money(price)} ${byReciprocal(w)} = ${money(rate)}.`,
          hint: `Divide the price by the weight: ${money(price)} ÷ ${frac(w)}.`,
        };
      }
    },
  },
  {
    ...rationalStories,
    id: 'math-7-rational-word-problems.two-changes',
    dok: 1,
    generate(r): FamilyItem {
      const kind = r.int(0, 2);
      const n = r.pick(NAMES);
      if (kind === 2) {
        const s = -r.int(20, 160) * 25;
        const [x, y] = [r.int(80, 240) * 25, r.int(40, 200) * 25];
        const end = s + x - y;
        return {
          type: 'multiple_choice',
          prompt: `${n}'s bank balance is ${money(s)}. ${n} deposits ${money(x)}, then pays a bill of ${money(y)}. What is ${n}'s balance now?`,
          correct: money(end),
          wrong: threeWrong(money(end), [s + x + y, s - x - y, -end, end + 1000].map(money)),
          explanation: `A deposit adds and a bill takes away: ${money(s)} + ${money(x)} − ${money(y)} = ${money(end)}.`,
          hint: 'Start with the balance. Add the deposit, then subtract the bill.',
        };
      }
      const diver = kind === 1;
      const s = diver ? -r.int(10, 60) * 50 : r.int(-48, 48) * 25 || -150;
      const [x, y] = diver ? [r.int(4, 24) * 50, r.int(4, 30) * 50] : [r.int(8, 60) * 25, r.int(8, 60) * 25];
      const end = s + x - y;
      const prompt = diver
        ? `A diver is at ${hundredths(s)} meters, below sea level. The diver rises ${hundredths(x)} meters, then swims down ${hundredths(y)} meters. What is the diver's elevation now, in meters?`
        : `At 6 a.m. the temperature was ${hundredths(s)}°C. By noon it had risen ${hundredths(x)}°C. By 9 p.m. it had fallen ${hundredths(y)}°C from noon. What was the temperature at 9 p.m., in °C?`;
      return {
        type: 'multiple_choice',
        prompt,
        correct: hundredths(end),
        wrong: threeWrong(hundredths(end), [s + x + y, s - x - y, -end, end + 200].map(hundredths)),
        explanation: `${diver ? 'Rising adds and going down subtracts' : 'A rise adds and a fall subtracts'}: ${hundredths(s)} + ${hundredths(x)} − ${hundredths(y)} = ${hundredths(end)}.`,
        hint: `Start at ${hundredths(s)}. Add the rise, then subtract the ${diver ? 'dive' : 'fall'}.`,
      };
    },
  },
  {
    ...rationalStories,
    id: 'math-7-rational-word-problems.repeated-change',
    dok: 1,
    generate(r): FamilyItem {
      const kind = r.int(0, 2);
      const count = r.int(3, 9);
      const step = kind === 0 ? r.int(1, 12) * 25 : kind === 1 ? r.int(2, 10) * 50 : r.int(1, 6) * 25;
      const total = -step * count;
      const fmt = kind === 0 ? money : hundredths;
      const prompt = [
        `A stock's price changed by ${money(-step)} each day for ${count} days. What was the total change in its price?`,
        `A submarine goes down ${hundredths(step)} meters each minute. What is the change in its elevation after ${count} minutes, in meters?`,
        `The water in a pool drops ${hundredths(step)} inches each day. What is the change in the water level after ${count} days, in inches?`,
      ][kind]!;
      return {
        type: 'multiple_choice',
        prompt,
        correct: fmt(total),
        wrong: threeWrong(fmt(total), [-total, -step * (count - 1), -step * (count + 1), total - step * 2].map(fmt)),
        explanation: `Each ${['day', 'minute', 'day'][kind]} the change is ${fmt(-step)}, so the total is ${count} × (${fmt(-step)}) = ${fmt(total)}. It is negative because the ${['price', 'elevation', 'water level'][kind]} goes down.`,
        hint: `The change each time is negative. Multiply it by the number of ${['days', 'minutes', 'days'][kind]}.`,
      };
    },
  },
  {
    ...rationalStories,
    id: 'math-7-rational-word-problems.steady-change',
    generate(r): FamilyItem {
      const kind = r.int(0, 2);
      const count = r.int(2, 8);
      // Per hour up to 1.5°C, per day up to 1.2 inches, per week up to $7.50.
      const step = kind === 2 ? r.int(2, 30) * 25 : kind === 0 ? r.int(2, 15) * 10 : r.int(1, 12) * 10;
      const total = step * count;
      const n = r.pick(NAMES);
      const fmt = kind === 2 ? money : hundredths;
      const prompt = [
        `Over ${count} hours, the temperature fell ${hundredths(total)}°C at a steady rate. What was the change in temperature each hour, in °C?`,
        `Over ${count} days, the water level in a pond dropped ${hundredths(total)} inches at a steady rate. What was the change in the water level each day, in inches?`,
        `${n}'s savings went down by ${money(total)} over ${count} weeks, the same amount each week. What was the change in ${n}'s savings each week?`,
      ][kind]!;
      return {
        type: 'multiple_choice',
        prompt,
        correct: fmt(-step),
        wrong: threeWrong(fmt(-step), [step, -total * count, -(step + 10), -(step * 2)].map(fmt)),
        explanation: `The total change is ${fmt(-total)}. Shared equally over ${count} ${['hours', 'days', 'weeks'][kind]}: ${fmt(-total)} ÷ ${count} = ${fmt(-step)}. It is negative because the amount went down.`,
        hint: `Write the total change as a negative number, then divide it by ${count}.`,
      };
    },
  },
  {
    ...multiStep,
    id: 'math-7-multi-step-rational.raise',
    generate(r): FamilyItem {
      const PARTS: [number, string][] = [[5, '1/20'], [10, '1/10'], [20, '1/5'], [25, '1/4'], [50, '1/2']];
      for (;;) {
        const [p, part] = r.pick(PARTS);
        const pay = r.int(24, 80) * 50;
        if ((pay * p) % 100 !== 0) continue;
        const raise = (pay * p) / 100;
        const n = r.pick(NAMES);
        return {
          type: 'multiple_choice',
          prompt: `${n} earns ${money(pay)} an hour and gets a ${p}% raise. What is ${n}'s new hourly pay?`,
          correct: money(pay + raise),
          wrong: threeWrong(money(pay + raise), [raise, pay + p * 100, pay - raise, pay + raise + 100].map(money)),
          explanation: `${p}% = ${part}, and ${part} of ${money(pay)} is ${money(raise)}. The new pay is ${money(pay)} + ${money(raise)} = ${money(pay + raise)} an hour.`,
          hint: `Write ${p}% as a fraction. Find that part of ${money(pay)}, then add it on.`,
        };
      }
    },
  },
  {
    ...multiStep,
    id: 'math-7-multi-step-rational.center',
    generate(r): FamilyItem {
      // Lengths in eighths of an inch.
      const STORIES = [
        { thing: 'towel bar', place: 'door', min: 24, max: 36, text: (l: string, w: string) => `A towel bar ${l} inches long goes in the center of a door ${w} inches wide. How far is each end of the bar from the edge of the door, in inches?` },
        { thing: 'picture', place: 'wall', min: 36, max: 60, text: (l: string, w: string) => `A picture ${l} inches wide hangs in the center of a wall ${w} inches wide. How far is each side of the picture from the end of the wall, in inches?` },
        { thing: 'shelf', place: 'closet', min: 30, max: 48, text: (l: string, w: string) => `A shelf ${l} inches long sits in the center of a closet ${w} inches wide. How much space is there at each end of the shelf, in inches?` },
      ];
      const story = r.pick(STORIES);
      const width = r.int(story.min, story.max) * 8 + r.int(0, 3) * 2;
      const length = r.int(8, story.min - 4) * 8 + r.int(1, 3) * 2;
      const gap: Frac = [width - length, 16];
      const left: Frac = [width - length, 8];
      const [w, l]: Frac[] = [[width, 8], [length, 8]];
      return {
        type: 'multiple_choice',
        prompt: story.text(show(l!), show(w!)),
        correct: show(gap),
        wrong: threeWrong(show(gap), [show(left), show([width + length, 16]), show([width, 16]), show(add(gap, [1, 2])), show(add(gap, whole(1)))]),
        explanation: `${show(w!)} − ${show(l!)} = ${show(left)} inches are left over. Split between the two sides, that is ${show(left)} ÷ 2 = ${show(gap)} inches on each side.`,
        hint: `Subtract the ${story.thing}'s length from the ${story.place}'s width. Then share what is left between the two sides.`,
      };
    },
  },
  {
    ...multiStep,
    id: 'math-7-multi-step-rational.estimate',
    generate(r): FamilyItem {
      const PARTS: Frac[] = [[1, 4], [3, 4], [1, 5], [4, 5]];
      for (;;) {
        const near = r.int(3, 25);
        const tenths = near * 10 + r.pick([-2, -1, 1, 2]);
        const part = r.pick(PARTS);
        const wholes = r.int(2, 12);
        const roundA = Math.round(tenths / 10);
        const roundB = wholes + (part[0] * 2 > part[1] ? 1 : 0);
        const exact = (tenths / 10) * (wholes + part[0] / part[1]);
        const est = roundA * roundB;
        const choices = [est, est * 10, est / 10, roundA + roundB];
        if (Math.abs(est - exact) > 0.15 * exact) continue;
        if (choices.slice(1).some((c) => Math.abs(c - exact) < 0.4 * exact)) continue;
        const b = show([wholes * part[1] + part[0], part[1]]);
        const story = r.int(0, 1) === 1;
        const a = story ? money(tenths * 10) : hundredths(tenths * 10);
        const n = r.pick(NAMES);
        const food = r.pick(FOODS);
        const shown = (x: number) => (story ? money(Math.round(x * 100)) : hundredths(Math.round(x * 100)));
        return {
          type: 'multiple_choice',
          prompt: story ? `A pound of ${food} costs ${a}. ${n} buys ${b} pounds. Which is the best estimate of the cost?` : `Which is the best estimate of ${a} × ${b}?`,
          correct: shown(est),
          wrong: threeWrong(shown(est), choices.slice(1).map(shown)),
          explanation: `${a} is about ${story ? `$${roundA}` : roundA} and ${b} is about ${roundB}, so the ${story ? 'cost' : 'product'} is about ${roundA} × ${roundB} = ${shown(est)}. The other choices are 10 times too big, 10 times too small, or add instead of multiplying.`,
          hint: 'Round each number to the nearest whole number, then multiply.',
        };
      }
    },
  },
  {
    ...multiStep,
    id: 'math-7-multi-step-rational.mixed-forms',
    generate(r): FamilyItem {
      const PARTS: Frac[] = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [3, 4]];
      const PERCENTS = [10, 20, 25, 30, 40, 50];
      for (;;) {
        const part = r.pick(PARTS);
        const p = r.pick(PERCENTS);
        const trail = r.int(0, 1) === 1;
        // Hundredths: cents, or hundredths of a kilometer.
        const start = trail ? r.int(60, 200) * 10 : r.int(20, 80) * 100;
        if ((start * part[0]) % part[1] !== 0) continue;
        const first = (start * part[0]) / part[1];
        const rest = start - first;
        if ((rest * p) % 100 !== 0 || (start * p) % 100 !== 0) continue;
        const second = (rest * p) / 100;
        const left = rest - second;
        const unit = trail ? hundredths : money;
        const n = r.pick(NAMES);
        return {
          type: 'multiple_choice',
          prompt: trail
            ? `A trail is ${hundredths(start)} km long. ${n} hikes ${frac(part)} of it in the morning and ${p}% of the rest after lunch. How many kilometers of the trail are left?`
            : `${n} has ${money(start)}. ${n} spends ${frac(part)} of it on a book, then ${p}% of what is left on lunch. How much money does ${n} have left?`,
          correct: unit(left),
          wrong: threeWrong(unit(left), [rest - (start * p) / 100, rest, second, start - second, left + 100, left + 50, left * 2].filter((x) => x > 0).map(unit)),
          explanation: `${frac(part)} of ${unit(start)} is ${unit(first)}, which leaves ${unit(rest)}. Then ${p}% of ${unit(rest)} is ${unit(second)}, which leaves ${unit(rest)} − ${unit(second)} = ${unit(left)}.`,
          hint: `Work in two steps. Find ${frac(part)} of the whole first, and take it away. The ${p}% is a percent of what is left, not of the whole.`,
        };
      }
    },
  },
  {
    ...scale,
    id: 'math-7-scale-drawings.actual-length',
    dok: 1,
    generate(r): FamilyItem {
      const map = r.int(0, 1) === 0;
      const k = map ? r.pick([10, 20, 25, 40, 50, 60]) : r.int(2, 5);
      const d: Frac = map ? [r.int(1, 6) * 4 + r.int(1, 3), 4] : [r.int(2, 9) * 2 + 1, 2];
      const actual = times(d, whole(k));
      const dropped = whole(k * Math.floor(d[0] / d[1]));
      return {
        type: 'multiple_choice',
        prompt: map
          ? `On a map, 1 inch stands for ${k} miles. Two towns are ${show(d)} inches apart on the map. How many miles apart are the towns?`
          : `On a floor plan, 1 centimeter stands for ${k} meters. A hallway is ${show(d)} centimeters long on the plan. How long is the real hallway, in meters?`,
        correct: show(actual),
        wrong: threeWrong(show(actual), [show(add(d, whole(k))), show(dropped), show(over(whole(k), d)), show(add(actual, whole(k)))]),
        explanation: `Each ${map ? 'inch' : 'centimeter'} on the ${map ? 'map' : 'plan'} is ${k} ${map ? 'miles' : 'meters'}, so ${show(d)} × ${k} = ${show(actual)} ${map ? 'miles' : 'meters'}.`,
        hint: `Each ${map ? 'inch' : 'centimeter'} stands for ${k} ${map ? 'miles' : 'meters'}. How many of them are there?`,
      };
    },
  },
  {
    ...scale,
    id: 'math-7-scale-drawings.drawing-length',
    dok: 1,
    generate(r): FamilyItem {
      const map = r.int(0, 1) === 0;
      const k = map ? r.pick([10, 20]) : r.pick([2, 4, 6, 8, 10]);
      const d: Frac = [r.int(2, 9) * 2 + r.int(0, 1), 2];
      const actual = k * d[0] / d[1];
      return {
        type: 'multiple_choice',
        prompt: map
          ? `On a map, 1 inch stands for ${k} miles. A road is ${actual} miles long. How long is the road on the map, in inches?`
          : `A floor plan uses 1 centimeter for every ${k} meters. A wall is ${actual} meters long. How long is the wall on the floor plan, in centimeters?`,
        correct: show(d),
        wrong: threeWrong(show(d), [show(whole(actual * k)), show(whole(actual - k)), show(over(whole(k), whole(actual))), show(add(d, whole(1)))]),
        explanation: `Each ${map ? 'inch' : 'centimeter'} stands for ${k} ${map ? 'miles' : 'meters'}, so divide: ${actual} ÷ ${k} = ${show(d)}.`,
        hint: `How many groups of ${k} ${map ? 'miles' : 'meters'} are in ${actual} ${map ? 'miles' : 'meters'}?`,
      };
    },
  },
  {
    ...scale,
    id: 'math-7-scale-drawings.actual-area',
    generate(r): FamilyItem {
      const garden = r.int(0, 1) === 1;
      const k = r.int(2, 5);
      const [a, b] = [r.int(2, 8), r.int(2, 8)];
      const area = a * b * k * k;
      const [small, big] = garden ? ['inch', 'feet'] : ['cm', 'm'];
      return {
        type: 'multiple_choice',
        prompt: garden
          ? `On a plan of a park, a garden is ${a} inches by ${b} inches. The scale is 1 inch to ${k} feet. What is the garden's actual area, in square feet?`
          : `On a floor plan, a room is ${a} cm by ${b} cm. The scale is 1 cm to ${k} m. What is the room's actual area, in square meters?`,
        correct: String(area),
        wrong: threeWrong(String(area), [a * b * k, a * b, 2 * (a + b) * k, area + k * k, area * 2].map(String)),
        explanation: `The real ${garden ? 'garden' : 'room'} is ${a} × ${k} = ${a * k} ${big} by ${b} × ${k} = ${b * k} ${big}, so its area is ${a * k} × ${b * k} = ${area} square ${big === 'm' ? 'meters' : 'feet'}.`,
        hint: `Find the real length and width first, using 1 ${small} to ${k} ${big}. Then find the area.`,
      };
    },
  },
  {
    ...scale,
    id: 'math-7-scale-drawings.new-scale',
    generate(r): FamilyItem {
      const THINGS = ['pool', 'barn', 'soccer field', 'bridge', 'parking lot'];
      for (;;) {
        const [k1, k2] = r.shuffle([2, 3, 4, 5, 6, 8, 10, 12]).slice(0, 2) as [number, number];
        const len = r.int(2, 12);
        const actual = len * k1;
        if ((actual * 2) % k2 !== 0) continue;
        const redrawn: Frac = simplest([actual, k2]);
        const thing = r.pick(THINGS);
        const n = r.pick(NAMES);
        return {
          type: 'multiple_choice',
          prompt: `A drawing of a ${thing} uses 1 cm for every ${k1} m, and the ${thing} is ${len} cm long on it. ${n} redraws it so that 1 cm stands for ${k2} m. How long is the ${thing} in the new drawing, in centimeters?`,
          correct: show(redrawn),
          wrong: threeWrong(show(redrawn), [show(simplest([len * k2, k1])), String(actual), String(len), show(add(redrawn, whole(1))), show(add(redrawn, [1, 2])), show(add(redrawn, whole(2)))]),
          explanation: `The real ${thing} is ${len} × ${k1} = ${actual} m long. In the new drawing each centimeter is ${k2} m, so it is ${actual} ÷ ${k2} = ${show(redrawn)} cm long.`,
          hint: 'Find the real length first. Then use the new scale.',
        };
      }
    },
  },
  {
    ...measure,
    id: 'math-7-area-volume-surface.composite-area',
    generate(r): FamilyItem {
      const n = r.pick(NAMES);
      if (r.int(0, 1) === 0) {
        for (;;) {
          const [l, w, h] = [r.int(6, 16), r.int(4, 12), r.int(2, 10)];
          if ((w * h) % 2 !== 0) continue;
          const area = l * w + (w * h) / 2;
          return {
            type: 'multiple_choice',
            prompt: `${n}'s garden is a rectangle ${l} m long and ${w} m wide, with a triangle on one ${w} m side. The triangle's height is ${h} m. What is the garden's total area, in square meters?`,
            correct: String(area),
            wrong: threeWrong(String(area), [l * w + w * h, l * w, l * w - (w * h) / 2, area + w].map(String)),
            explanation: `The rectangle is ${l} × ${w} = ${l * w} square meters. The triangle is 1/2 × ${w} × ${h} = ${(w * h) / 2} square meters. Together: ${l * w} + ${(w * h) / 2} = ${area} square meters.`,
            hint: 'Split the garden into the rectangle and the triangle. A triangle’s area is half its base times its height.',
          };
        }
      }
      const window_ = r.int(0, 1) === 1;
      const [l, w] = window_ ? [r.int(10, 20), r.int(8, 10)] : [r.int(8, 20), r.int(6, 15)];
      const [a, b] = [r.int(2, 5), r.int(2, 5)];
      const area = l * w - a * b;
      return {
        type: 'multiple_choice',
        prompt: window_
          ? `A wall is ${l} ft wide and ${w} ft tall. It has a window ${a} ft by ${b} ft. How many square feet of the wall need paint?`
          : `A deck is ${l} ft by ${w} ft. It has a ${a} ft by ${b} ft hole for a tree. What is the area of the deck, in square feet?`,
        correct: String(area),
        wrong: threeWrong(String(area), [l * w + a * b, l * w, (l - a) * (w - b), area - a].map(String)),
        explanation: `The whole ${window_ ? 'wall' : 'deck'} is ${l} × ${w} = ${l * w} square feet. Take away the ${window_ ? 'window' : 'hole'}, ${a} × ${b} = ${a * b} square feet: ${l * w} − ${a * b} = ${area}.`,
        hint: `Find the area of the whole ${window_ ? 'wall' : 'deck'}, then take away the part that is missing.`,
      };
    },
  },
  {
    ...measure,
    id: 'math-7-area-volume-surface.prism-volume',
    generate(r): FamilyItem {
      const kind = r.int(0, 2);
      for (;;) {
        if (kind === 2) {
          const [a, c, h, len] = [r.int(2, 6), r.int(3, 9), r.int(1, 4), r.int(4, 12)];
          if (c <= a || ((a + c) * h) % 2 !== 0) continue;
          const end = ((a + c) * h) / 2;
          return {
            type: 'multiple_choice',
            prompt: `A water trough is a prism. Each end is a trapezoid with parallel sides ${a} ft and ${c} ft and a height of ${h} ft. The trough is ${len} ft long. What is its volume, in cubic feet?`,
            correct: String(end * len),
            wrong: threeWrong(String(end * len), [(a + c) * h * len, end, a * h * len, end * len + len].map(String)),
            explanation: `The area of an end is 1/2 × (${a} + ${c}) × ${h} = ${end} square feet. The volume is that area times the length: ${end} × ${len} = ${end * len} cubic feet.`,
            hint: 'Find the area of one end first. Then multiply by the length of the prism.',
          };
        }
        const [b, h, len] = [r.int(3, 12), r.int(2, 8), r.int(4, 20)];
        if ((b * h) % 2 !== 0) continue;
        const end = (b * h) / 2;
        return {
          type: 'multiple_choice',
          prompt:
            kind === 0
              ? `A tent is a triangular prism. Its front is a triangle with a base of ${b} ft and a height of ${h} ft. The tent is ${len} ft long. What is its volume, in cubic feet?`
              : `A ramp is a triangular prism. Its side is a right triangle with a base of ${b} ft and a height of ${h} ft. The ramp is ${len} ft wide. What is its volume, in cubic feet?`,
          correct: String(end * len),
          wrong: threeWrong(String(end * len), [b * h * len, end, b * len, end * len + len].map(String)),
          explanation: `The triangle's area is 1/2 × ${b} × ${h} = ${end} square feet. The volume is that area times the ${kind === 0 ? 'length' : 'width'}: ${end} × ${len} = ${end * len} cubic feet.`,
          hint: 'Find the area of the triangle first, remembering the 1/2. Then multiply by how far the prism goes back.',
        };
      }
    },
  },
  {
    ...measure,
    id: 'math-7-area-volume-surface.surface-area',
    generate(r): FamilyItem {
      // Three different lengths, and never a box whose volume equals its surface area (4 × 6 × 12).
      let [l, w, h] = [0, 0, 0];
      do [l, w, h] = r.shuffle(Array.from({ length: 11 }, (_, i) => i + 2)).slice(0, 3) as [number, number, number];
      while (l * w * h === 2 * (l * w + l * h + w * h));
      const faces = l * w + l * h + w * h;
      const surface = 2 * faces;
      const STORIES = [
        `How much cardboard does it take to cover all six faces of a box ${l} in long, ${w} in wide and ${h} in tall, in square inches?`,
        `A gift box is ${l} in long, ${w} in wide and ${h} in tall. How much paper covers all six of its faces, in square inches?`,
        `A wooden toy chest is ${l} in long, ${w} in wide and ${h} in tall. What is the area of all six faces that need paint, in square inches?`,
      ];
      return {
        type: 'multiple_choice',
        prompt: r.pick(STORIES),
        correct: String(surface),
        wrong: threeWrong(String(surface), [l * w * h, faces, 6 * l * w, surface + 2 * l, surface + 2 * w].map(String)),
        explanation: `The box has two faces of each size: ${l} × ${w} = ${l * w}, ${l} × ${h} = ${l * h} and ${w} × ${h} = ${w * h}. The surface area is 2 × (${l * w} + ${l * h} + ${w * h}) = ${surface} square inches.`,
        hint: 'A box has 6 faces in 3 matching pairs. Find the area of one of each pair, add them, then double.',
      };
    },
  },
];
