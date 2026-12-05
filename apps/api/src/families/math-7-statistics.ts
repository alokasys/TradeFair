/**
 * Grade 7 statistics and probability: representative samples (7.SP.A.1),
 * inferences from random samples (7.SP.A.2), how far apart two distributions
 * are (7.SP.B.3), comparing two samples (7.SP.B.4), long-run relative
 * frequency (7.SP.C.6) and compound events (7.SP.C.8). Data are given in
 * words, so no figure is needed.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { show, simplest, type Frac } from './math-5-fractions.js';
import { withCommas } from './math-4-place-value.js';

const base = { version: 1, gradeLevel: '7', subject: 'math' as const, dok: 2 as const, difficultyTier: 'medium' as const };
const std = (code: string) => `CCSS.MATH.CONTENT.7.${code}`;
const NAMES = ['Ana', 'Ben', 'Kai', 'Lena', 'Max', 'Priya', 'Omar', 'Zoe', 'Theo', 'Ivy', 'Sam', 'Mia'];
const list = (xs: string[]) => (xs.length === 1 ? xs[0]! : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const n = withCommas;
/** Tenths without a trailing ".0": 25 → "2.5", 20 → "2". */
const tenths = (t: number) => (t % 10 === 0 ? String(t / 10) : `${Math.floor(t / 10)}.${t % 10}`);

/** Three different wrong strings, the likely mistakes first. */
function threeWrong(answer: string, candidates: string[]): [string, string, string] {
  const out = [...new Set(candidates)].filter((c) => c !== answer).slice(0, 3);
  if (out.length < 3) throw new Error(`only ${out.length} wrong choices for ${answer}`);
  return out as [string, string, string];
}

const sampling = { ...base, skillId: 'math-7-sampling', standards: [std('SP.A.1')], tags: ['statistics', 'sampling'] };
const inference = { ...base, skillId: 'math-7-sample-inferences', standards: [std('SP.A.2')], tags: ['statistics', 'sampling', 'proportions'] };
const overlap = { ...base, skillId: 'math-7-distribution-overlap', standards: [std('SP.B.3')], tags: ['statistics', 'variability'] };
const compare = { ...base, skillId: 'math-7-compare-samples', standards: [std('SP.B.4')], tags: ['statistics', 'measures-of-center'] };
const frequency = { ...base, skillId: 'math-7-relative-frequency', standards: [std('SP.C.6')], tags: ['probability', 'relative-frequency'] };
const compound = { ...base, skillId: 'math-7-compound-events', standards: [std('SP.C.8')], tags: ['probability', 'compound-events'] };

// Who wants to know what, the whole population, and four ways to pick a sample of k: at random from everyone, and three that leave people out.
const SURVEYS = [
  {
    lead: (p: number) => `The principal wants to know which after-school club the ${n(p)} students would most like.`,
    whole: 'students',
    random: (k: number) => `${k} students chosen at random from the whole school`,
    biased: (k: number) => [`the ${k} students who are already in the chess club`, `the first ${k} students to walk into the cafeteria`, `${k} students who choose to answer an online poll`],
  },
  {
    lead: (p: number) => `The town council wants to know how the ${n(p)} people in town feel about a new dog park.`,
    whole: 'people in town',
    random: (k: number) => `${k} people chosen at random from the whole town`,
    biased: (k: number) => [`${k} people walking their dogs at the dog show`, `the first ${k} people waiting at one bus stop`, `${k} people who choose to answer an online poll`],
  },
  {
    lead: (p: number) => `A factory makes ${n(p)} light bulbs a day. A worker wants to know what fraction of them are broken.`,
    whole: 'bulbs',
    random: (k: number) => `${k} bulbs chosen at random from the whole day's bulbs`,
    biased: (k: number) => [`${k} bulbs that customers sent back as broken`, `the first ${k} bulbs made early in the morning`, `${k} bulbs taken from the top of one box`],
  },
  {
    lead: (p: number) => `A library wants to know how many books its ${n(p)} members read each month.`,
    whole: 'members',
    random: (k: number) => `${k} members chosen at random from the whole member list`,
    biased: (k: number) => [`the ${k} members who come to the book club`, `the first ${k} members through the door on Saturday`, `${k} members who choose to answer an email`],
  },
  {
    lead: (p: number) => `A coach wants to know the favorite sport of the ${n(p)} students at the school.`,
    whole: 'students',
    random: (k: number) => `${k} students chosen at random from the whole school`,
    biased: (k: number) => [`the ${k} students on the basketball team`, `the first ${k} students to arrive at the gym`, `${k} students who choose to answer an online poll`],
  },
];

// A group asked about something it's more likely than others to want.
const SKEWED = [
  { group: (k: number) => `the ${k} students in the soccer club`, topic: 'whether the school should build a new soccer field', reason: 'Soccer players are more likely than other students to want a new field.' },
  { group: (k: number) => `${k} people at the public library`, topic: 'whether the town should spend more money on the library', reason: 'People at the library are more likely than others to want it to get more money.' },
  { group: (k: number) => `${k} shoppers at a bike shop`, topic: 'whether the town should build more bike lanes', reason: 'People at a bike shop are more likely than others to ride bikes.' },
  { group: (k: number) => `the ${k} students in the school band`, topic: 'which new club the school should start next year', reason: 'Band students are more likely than other students to choose a music club.' },
  { group: (k: number) => `${k} people leaving a pizza restaurant`, topic: 'which food the town should serve at its fair', reason: 'People leaving a pizza place are more likely than others to choose pizza.' },
];

const SCALE_STORIES = [
  { text: (s: number, k: number, p: number) => `In a random sample of ${s} students, ${k} said pizza is their favorite lunch. There are ${n(p)} students in the school. About how many students would say pizza?` },
  { text: (s: number, k: number, p: number) => `In a random sample of ${s} voters, ${k} said they will vote for Ana. The town has ${n(p)} voters. About how many voters will vote for Ana?` },
  { text: (s: number, k: number, p: number) => `In a random sample of ${s} trees in a park, ${k} had a leaf disease. The park has ${n(p)} trees. About how many trees in the park have the disease?` },
  { text: (s: number, k: number, p: number) => `In a random sample of ${s} phones from a store's stock, ${k} had scratched screens. The store has ${n(p)} phones. About how many phones have scratched screens?` },
];

const MEASURES = [
  { groups: ['basketball players', 'soccer players'], what: 'mean height', unit: 'cm', lo: 150, hi: 185 },
  { groups: ['Class A students', 'Class B students'], what: 'mean quiz score', unit: 'points', lo: 60, hi: 70 },
  { groups: ['eighth graders', 'sixth graders'], what: 'mean typing speed', unit: 'words per minute', lo: 20, hi: 45 },
];

const SAMPLE_PAIRS = [
  { a: 'seventh-grade book', b: 'fourth-grade book', intro: (a: string, b: string) => `Word lengths in a random sample of words from a seventh-grade science book: ${a}. From a fourth-grade science book: ${b}.`, lo: 2, hi: 12 },
  { a: 'fertilizer', b: 'no-fertilizer', intro: (a: string, b: string) => `Heights in cm of a random sample of plants grown with fertilizer: ${a}. Grown without fertilizer: ${b}.`, lo: 8, hi: 40 },
  { a: 'Room A', b: 'Room B', intro: (a: string, b: string) => `Minutes of homework for a random sample of students in Room A: ${a}. In Room B: ${b}.`, lo: 10, hi: 60 },
];

/** Five whole numbers from lo to hi whose mean is a whole number, not all the same. */
function sample5(r: Rng, lo: number, hi: number): number[] {
  for (;;) {
    const xs = Array.from({ length: 5 }, () => r.int(lo, hi));
    const sum = xs.reduce((s, x) => s + x, 0);
    if (sum % 5 === 0 && new Set(xs).size > 2) return xs;
  }
}
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const range = (xs: number[]) => Math.max(...xs) - Math.min(...xs);

const CHANCES: { text: string; of: Frac; device: string }[] = [
  { device: 'A number cube is rolled', text: 'a 3 or a 6', of: [2, 6] },
  { device: 'A number cube is rolled', text: 'an even number', of: [3, 6] },
  { device: 'A number cube is rolled', text: 'a 5', of: [1, 6] },
  { device: 'A number cube is rolled', text: 'a number greater than 4', of: [2, 6] },
  { device: 'A fair coin is flipped', text: 'heads', of: [1, 2] },
  { device: 'A spinner with 4 equal sections, 1 of them red, is spun', text: 'red', of: [1, 4] },
  { device: 'A spinner with 5 equal sections, 2 of them red, is spun', text: 'red', of: [2, 5] },
  { device: 'A spinner with 8 equal sections, 3 of them red, is spun', text: 'red', of: [3, 8] },
];

const TRIALS = [
  { text: (k: number, t: number, m: number) => `A spinner landed on red ${k} times in ${t} spins. About how many times would you expect it to land on red in ${n(m)} spins?` },
  { text: (k: number, t: number, m: number) => `A thumbtack landed point up ${k} times in ${t} drops. About how many times would you expect it to land point up in ${n(m)} drops?` },
  { text: (k: number, t: number, m: number) => `A paper cup landed on its side ${k} times in ${t} tosses. About how many times would you expect it to land on its side in ${n(m)} tosses?` },
  { text: (k: number, t: number, m: number) => `A basketball player made ${k} of the last ${t} free throws. About how many would you expect the player to make in the next ${n(m)} free throws?` },
];

const COLORS = ['red', 'blue', 'green', 'yellow', 'purple'];
type Stage = { name: string; outcomes: string[]; doing: string };
const coin: Stage = { name: 'coin', outcomes: ['heads', 'tails'], doing: 'flips a coin' };
const cube: Stage = { name: 'number cube', outcomes: ['1', '2', '3', '4', '5', '6'], doing: 'rolls a number cube' };
const spinner = (k: number): Stage => ({ name: 'spinner', outcomes: COLORS.slice(0, k), doing: `spins a spinner with ${k} equal sections: ${list(COLORS.slice(0, k))}` });

// Events on one stage, by which outcomes count.
const EVENTS: Record<string, { text: string; hits: (o: string) => boolean }[]> = {
  coin: [
    { text: 'heads', hits: (o) => o === 'heads' },
    { text: 'tails', hits: (o) => o === 'tails' },
  ],
  'number cube': [
    { text: 'an even number', hits: (o) => Number(o) % 2 === 0 },
    { text: 'a number less than 3', hits: (o) => Number(o) < 3 },
    { text: 'a 6', hits: (o) => o === '6' },
    { text: 'a number greater than 2', hits: (o) => Number(o) > 2 },
  ],
  spinner: [
    { text: 'red', hits: (o) => o === 'red' },
    { text: 'blue or green', hits: (o) => o === 'blue' || o === 'green' },
  ],
};

export const gradeSevenStatisticsFamilies: ItemFamily[] = [
  {
    ...sampling,
    id: 'math-7-sampling.which-sample',
    generate(r): FamilyItem {
      const s = r.pick(SURVEYS);
      const p = r.int(6, 30) * 50;
      const k = r.pick([20, 25, 30, 40, 50]);
      const correct = s.random(k);
      return {
        type: 'multiple_choice',
        prompt: `${s.lead(p)} Which sample is most likely to represent all ${n(p)} ${s.whole}?`,
        correct,
        wrong: s.biased(k) as [string, string, string],
        explanation: `Picking at random from all ${n(p)} ${s.whole} gives each one the same chance to be chosen, so the sample is likely to be like the whole group. Each other sample leaves some ${s.whole} out, or picks ones that are likely to answer the same way.`,
        hint: 'Which way of choosing gives every one of them the same chance to be picked?',
      };
    },
  },
  {
    ...sampling,
    id: 'math-7-sampling.why-not',
    generate(r): FamilyItem {
      const s = r.pick(SKEWED);
      const k = r.int(4, 12) * 5;
      const who = r.pick(NAMES);
      return {
        type: 'multiple_choice',
        prompt: `${who} asks ${s.group(k)} ${s.topic}. Why might the results not represent the whole town or school?`,
        correct: s.reason,
        wrong: [
          `A sample of ${k} is too small to tell anything about a whole group.`,
          'The question should have been asked in writing, not out loud.',
          'The survey should have been done on a weekend, not a weekday.',
        ],
        explanation: `${s.reason} The sample isn't random, so it can lean one way. A random sample of ${k} would be large enough to give a useful estimate.`,
        hint: 'Think about who was asked. Are they likely to answer like everyone else?',
      };
    },
  },
  {
    ...inference,
    id: 'math-7-sample-inferences.scale-up',
    dok: 1,
    generate(r): FamilyItem {
      const story = r.pick(SCALE_STORIES);
      const s = r.pick([20, 25, 40, 50, 80, 100]);
      const k = r.int(Math.ceil(s / 10), Math.floor((s * 7) / 10));
      const m = r.int(5, Math.floor(5000 / s));
      const p = s * m;
      const est = k * m;
      return {
        type: 'multiple_choice',
        prompt: story.text(s, k, p),
        correct: n(est),
        wrong: threeWrong(n(est), [k, p - est, k * s, est + s, est * 2].map(n)),
        explanation: `${k} out of ${s} is the same fraction as ${n(est)} out of ${n(p)}, because ${n(p)} is ${m} times ${s}: ${k} × ${m} = ${n(est)}.`,
        hint: `How many times as big as the sample of ${s} is the whole group of ${n(p)}?`,
      };
    },
  },
  {
    ...inference,
    id: 'math-7-sample-inferences.several-samples',
    generate(r): FamilyItem {
      for (;;) {
        const s = r.pick([20, 25, 40, 50]);
        const m = r.pick([20, 40, 50, 100]);
        const center = r.int(Math.ceil(s * 0.3), Math.floor(s * 0.7));
        const counts = Array.from({ length: 4 }, () => center + r.int(-4, 4));
        const [lo, hi] = [Math.min(...counts), Math.max(...counts)];
        if (hi - lo < 3) continue;
        const name = r.pick(['Ana', 'Ben', 'Lena', 'Omar']);
        const p = s * m;
        const between = (a: number, b: number) => `Between ${n(a)} and ${n(b)}`;
        const correct = between(lo * m, hi * m);
        return {
          type: 'multiple_choice',
          prompt: `Four random samples of ${s} voters each found ${list(counts.map(String))} voters for ${name}. About how many of the town's ${n(p)} voters might vote for ${name}?`,
          correct,
          wrong: threeWrong(correct, [between(lo, hi), `Exactly ${n(counts[0]! * m)}`, `About ${n(counts.reduce((a, b) => a + b, 0) * m)}`, between(lo * s, hi * s)]),
          explanation: `The town has ${m} times as many voters as one sample, since ${n(p)} ÷ ${s} = ${m}. The samples give estimates from ${lo} × ${m} = ${n(lo * m)} to ${hi} × ${m} = ${n(hi * m)}, so the number is likely between them. No one sample gives the exact number.`,
          hint: `Scale each sample up to the whole town. How far apart are the estimates?`,
        };
      }
    },
  },
  {
    ...overlap,
    id: 'math-7-distribution-overlap.how-many-mads',
    generate(r): FamilyItem {
      for (;;) {
        const g = r.pick(MEASURES);
        const mad = r.int(2, 6);
        const k = r.pick([10, 15, 20, 25, 30, 40]);
        if ((k * mad) % 10 !== 0) continue;
        const diff = (k * mad) / 10;
        const low = r.int(g.lo, g.hi);
        const high = low + diff;
        const [first, second] = r.int(0, 1) === 0 ? [0, 1] : [1, 0];
        const means = [high, low];
        const correct = tenths(k);
        return {
          type: 'multiple_choice',
          prompt: `The ${g.groups[first]}’ ${g.what} is ${means[first]} ${g.unit}, and the ${g.groups[second]}’ is ${means[second]} ${g.unit}. Each group's mean absolute deviation is ${mad} ${g.unit}. The difference between the means is how many times the mean absolute deviation?`,
          correct,
          wrong: threeWrong(correct, [String(diff), tenths(k + 10), tenths(k + 20), String(diff * mad)]),
          explanation: `The means differ by ${high} − ${low} = ${diff} ${g.unit}. ${diff} ÷ ${mad} = ${correct}, so the difference is ${correct} times the mean absolute deviation.`,
          hint: 'Find the difference between the means. Then divide it by the mean absolute deviation.',
        };
      }
    },
  },
  {
    ...overlap,
    id: 'math-7-distribution-overlap.least-overlap',
    generate(r): FamilyItem {
      for (;;) {
        const pairs = Array.from({ length: 3 }, () => {
          const mad = r.int(2, 8);
          const low = r.int(60, 80);
          return { low, high: low + r.int(4, 20), mad };
        });
        const ratio = (p: { low: number; high: number; mad: number }) => (p.high - p.low) / p.mad;
        const ratios = pairs.map(ratio);
        const best = ratios.indexOf(Math.max(...ratios));
        const widest = pairs.map((p) => p.high - p.low).indexOf(Math.max(...pairs.map((p) => p.high - p.low)));
        if (new Set(ratios).size < 3 || new Set(pairs.map((p) => p.high - p.low)).size < 3) continue;
        // A clear winner: at least half a deviation ahead of the next pair.
        if ([...ratios].sort((a, b) => b - a).reduce((gap, x, i, xs) => (i === 1 ? xs[0]! - x : gap), 0) < 0.5) continue;
        // Half the time the pair farthest apart in means isn't the answer, so the spread has to be used.
        if (r.int(0, 1) === 0 && best === widest) continue;
        const said = pairs.map((p, i) => `Pair ${i + 1}: means ${p.low} and ${p.high}, each with a mean absolute deviation of ${p.mad}.`).join(' ');
        return {
          type: 'multiple_choice',
          prompt: `Three pairs of classes took the same quiz. ${said} Which pair's dot plots would overlap the least?`,
          correct: `Pair ${best + 1}`,
          wrong: [...[0, 1, 2].filter((i) => i !== best).map((i) => `Pair ${i + 1}`), 'All three would overlap the same'] as [string, string, string],
          explanation: `Compare each difference in means with its mean absolute deviation: ${pairs.map((p, i) => `Pair ${i + 1}, ${p.high - p.low} ÷ ${p.mad} ${(p.high - p.low) % p.mad === 0 ? '=' : '≈'} ${tenths(Math.round(ratio(p) * 10))}`).join('; ')}. Pair ${best + 1}'s means are the most deviations apart, so its dot plots overlap the least.`,
          hint: 'For each pair, divide the difference in means by the mean absolute deviation. Which pair is the most deviations apart?',
        };
      }
    },
  },
  {
    ...compare,
    id: 'math-7-compare-samples.centers',
    generate(r): FamilyItem {
      for (;;) {
        const pair = r.pick(SAMPLE_PAIRS);
        const [a, b] = [sample5(r, pair.lo, pair.hi), sample5(r, pair.lo, pair.hi)];
        const d = mean(a) - mean(b);
        if (d === 0) continue;
        const [more, less, by] = d > 0 ? [pair.a, pair.b, d] : [pair.b, pair.a, -d];
        const sums = Math.abs(a.reduce((s, x) => s + x, 0) - b.reduce((s, x) => s + x, 0));
        if (sums === by) continue;
        const says = (x: string, y: string, k: number) => `The mean for the ${x} sample is ${k} more than for the ${y} sample.`;
        const correct = says(more, less, by);
        return {
          type: 'multiple_choice',
          prompt: `${pair.intro(a.join(', '), b.join(', '))} Which statement is best supported by the data?`,
          correct,
          wrong: threeWrong(correct, [says(less, more, by), says(more, less, sums), 'The two samples have the same mean, so neither is larger.', says(more, less, by + 1)]),
          explanation: `The ${pair.a} sample's mean is ${a.join(' + ')} = ${a.reduce((s, x) => s + x, 0)}, ÷ 5 = ${mean(a)}. The ${pair.b} sample's mean is ${b.reduce((s, x) => s + x, 0)} ÷ 5 = ${mean(b)}. The ${more} sample's mean is ${by} more.`,
          hint: 'Find each sample’s mean: add its five numbers and divide by 5. Then compare.',
        };
      }
    },
  },
  {
    ...compare,
    id: 'math-7-compare-samples.spread',
    generate(r): FamilyItem {
      for (;;) {
        const pair = r.pick(SAMPLE_PAIRS);
        const [a, b] = [sample5(r, pair.lo, pair.hi), sample5(r, pair.lo, pair.hi)];
        const [ra, rb] = [range(a), range(b)];
        if (ra === rb) continue;
        const said = (x: string, k: number) => `The ${x} sample, with a range of ${k}`;
        const [wide, wideR, narrow, narrowR] = ra > rb ? [pair.a, ra, pair.b, rb] : [pair.b, rb, pair.a, ra];
        const wideMax = Math.max(...(ra > rb ? a : b));
        const correct = said(wide, wideR);
        return {
          type: 'multiple_choice',
          prompt: `${pair.intro(a.join(', '), b.join(', '))} Which sample's data vary more, as measured by the range?`,
          correct,
          wrong: threeWrong(correct, [said(narrow, narrowR), said(wide, wideMax), said(narrow, Math.max(...(ra > rb ? b : a))), said(wide, wideR + 1)]),
          explanation: `The range is the greatest value minus the least. The ${pair.a} sample: ${Math.max(...a)} − ${Math.min(...a)} = ${ra}. The ${pair.b} sample: ${Math.max(...b)} − ${Math.min(...b)} = ${rb}. The ${wide} sample's range is greater, so its data vary more.`,
          hint: 'For each sample, subtract the least value from the greatest.',
        };
      }
    },
  },
  {
    ...frequency,
    id: 'math-7-relative-frequency.predict',
    dok: 1,
    generate(r): FamilyItem {
      const c = r.pick(CHANCES);
      const [k, d] = c.of;
      const trials = d * r.int(10, 200);
      const expect = (trials * k) / d;
      const [sk, sd] = simplest(c.of);
      return {
        type: 'multiple_choice',
        prompt: `${c.device} ${n(trials)} times. About how many times would you expect ${c.text}?`,
        correct: n(expect),
        wrong: threeWrong(n(expect), [trials - expect, trials / d, expect * 2, expect + d, expect + 10, expect - d].filter((x) => x > 0).map(n)),
        explanation: `The probability of ${c.text} is ${k}/${d}${sk !== k ? ` = ${sk}/${sd}` : ''}. ${show([sk, sd])} of ${n(trials)} is ${n(expect)}, so expect about ${n(expect)} times, though probably not exactly.`,
        hint: `What fraction of the outcomes are ${c.text}? Take that fraction of ${n(trials)}.`,
      };
    },
  },
  {
    ...frequency,
    id: 'math-7-relative-frequency.from-data',
    generate(r): FamilyItem {
      const story = r.pick(TRIALS);
      const t = r.pick([20, 25, 30, 40, 50, 60, 100, 150, 200]);
      const k = r.int(Math.ceil(t / 10), Math.floor((t * 9) / 10));
      const times = r.int(2, 10);
      const m = t * times;
      const expect = k * times;
      return {
        type: 'multiple_choice',
        prompt: story.text(k, t, m),
        correct: n(expect),
        wrong: threeWrong(n(expect), [k, m - expect, k + (m - t), expect + times, expect * 2].map(n)),
        explanation: `${k} out of ${t} is the relative frequency so far. ${n(m)} is ${times} times ${t}, so expect about ${k} × ${times} = ${n(expect)}.`,
        hint: `What fraction of the ${t} tries did it happen? Use the same fraction of ${n(m)}.`,
      };
    },
  },
  {
    ...compound,
    id: 'math-7-compound-events.sample-space',
    dok: 1,
    generate(r): FamilyItem {
      const pairs: [Stage, Stage][] = [[coin, cube], [coin, spinner(r.int(3, 5))], [cube, spinner(r.int(3, 5))], [cube, cube]];
      const [x, y] = r.pick(pairs);
      const who = r.pick(NAMES);
      const two = x === y;
      const total = x.outcomes.length * y.outcomes.length;
      return {
        type: 'multiple_choice',
        prompt: two ? `${who} rolls two number cubes. How many outcomes are in the sample space?` : `${who} ${x.doing} and ${y.doing}. How many outcomes are in the sample space?`,
        correct: String(total),
        wrong: threeWrong(String(total), [x.outcomes.length + y.outcomes.length, Math.max(x.outcomes.length, y.outcomes.length), total * 2, total - 1].map(String)),
        explanation: `Each of the ${x.outcomes.length} outcomes of the ${x.name} can go with each of the ${y.outcomes.length} outcomes of the ${two ? 'other number cube' : y.name}, so there are ${x.outcomes.length} × ${y.outcomes.length} = ${total} outcomes.`,
        hint: 'Make a table: one stage’s outcomes across the top, the other’s down the side. How many boxes are there?',
      };
    },
  },
  {
    ...compound,
    id: 'math-7-compound-events.probability',
    generate(r): FamilyItem {
      const who = r.pick(NAMES);
      if (r.int(0, 3) === 0) {
        const sum = r.pick([3, 4, 5, 6, 7, 8, 9, 10, 11]);
        const ways = 6 - Math.abs(7 - sum);
        const p: Frac = simplest([ways, 36]);
        return {
          type: 'multiple_choice',
          prompt: `${who} rolls two number cubes and adds the numbers. What is the probability that the sum is ${sum}?`,
          correct: show(p),
          wrong: threeWrong(show(p), [show(simplest([1, 11])), show(simplest([ways, 12])), show(simplest([ways + 1, 36])), show(simplest([1, 36]))].filter((w) => w !== show(p))),
          explanation: `There are 6 × 6 = 36 equally likely outcomes. ${ways} of them add up to ${sum}, so the probability is ${ways}/36${show(p) !== `${ways}/36` ? ` = ${show(p)}` : ''}.`,
          hint: 'List the pairs of numbers that add up to the sum. How many outcomes are there in all?',
        };
      }
      const pairs: [Stage, Stage][] = [[coin, cube], [coin, spinner(r.int(3, 5))], [cube, spinner(r.int(3, 5))]];
      const [x, y] = r.pick(pairs);
      const [ex, ey] = [r.pick(EVENTS[x.name]!), r.pick(EVENTS[y.name]!)];
      const hx = x.outcomes.filter(ex.hits).length;
      const hy = y.outcomes.filter(ey.hits).length;
      const [nx, ny] = [x.outcomes.length, y.outcomes.length];
      const p = simplest([hx * hy, nx * ny]);
      return {
        type: 'multiple_choice',
        prompt: `${who} ${x.doing} and ${y.doing}. What is the probability of ${ex.text} and ${ey.text}?`,
        correct: show(p),
        wrong: threeWrong(show(p), [show(simplest([hx * ny + hy * nx, nx * ny])), show(simplest([hx * hy, nx + ny])), show(simplest([hx, nx])), show(simplest([hy, ny])), show(simplest([hx * hy + 1, nx * ny]))].filter((w) => w !== show(p))),
        explanation: `There are ${nx} × ${ny} = ${nx * ny} equally likely outcomes. ${hx} × ${hy} = ${hx * hy} of them are ${ex.text} and ${ey.text}, so the probability is ${hx * hy}/${nx * ny}${show(p) !== `${hx * hy}/${nx * ny}` ? ` = ${show(p)}` : ''}.`,
        hint: 'Count all the outcomes in the sample space, then count the ones that match both parts.',
      };
    },
  },
];
