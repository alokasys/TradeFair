/**
 * Grade 6 statistics, built to the item specs in content/specs/math/6/SP.md:
 * - math-6-statistical-questions: CCSS 6.SP.A.1 and A.3, telling statistical
 *   questions from questions with one answer, and what a measure of center or
 *   of variation says;
 * - math-6-data-displays: CCSS 6.SP.A.2 and B.4, reading dot plots,
 *   histograms and box plots;
 * - math-6-data-summaries: CCSS 6.SP.B.5, the mean, median, mean absolute
 *   deviation and interquartile range of a list, and which center fits data
 *   with an outlier.
 * Quartiles are the medians of the lower and upper halves, leaving out the
 * middle value when the count is odd. Wrong options come from the
 * misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { BoxPlotFigure, HistogramFigure, LinePlotFigure } from './figures.js';
import type { Rng } from './rng.js';

const std = (code: string) => `CCSS.MATH.CONTENT.6.SP.${code}`;
const questions = { version: 1, skillId: 'math-6-statistical-questions', subject: 'math' as const, gradeLevel: '6', tags: ['statistics', 'statistical-questions'] };
const displays = { version: 1, skillId: 'math-6-data-displays', subject: 'math' as const, gradeLevel: '6', tags: ['statistics', 'data-displays'] };
const summaries = { version: 1, skillId: 'math-6-data-summaries', subject: 'math' as const, gradeLevel: '6', tags: ['statistics', 'measures-of-center', 'variability'] };

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
const listed = (xs: number[]) => `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;
const listedQuotes = (qs: string[]) => `${qs.slice(0, -1).map((q) => `"${q}"`).join(', ')} and "${qs.at(-1)}"`;
const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

function medianOf(xs: number[]): number {
  const s = sorted(xs);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}
/** The lower and upper quartiles: medians of the lower and upper halves, without the middle value when the count is odd. */
function quartiles(xs: number[]): [number, number] {
  const s = sorted(xs);
  const h = s.length >> 1;
  return [medianOf(s.slice(0, h)), medianOf(s.slice(s.length - h))];
}
/** Values beyond 1.5 interquartile ranges from the box. Grade 6 says "far from the rest"; this keeps every generated outlier one by the usual rule too. */
function outliers(xs: number[]): number[] {
  const [q1, q3] = quartiles(xs);
  const iqr = q3 - q1;
  return xs.filter((x) => x < q1 - 1.5 * iqr || x > q3 + 1.5 * iqr);
}

// ---------------------------------------------------------------------------
// Statistical questions (6.SP.A.1): pairs about the same thing, the first
// expecting answers that vary, the second with a single answer.

const PAIRS: [string, string][] = [
  ['How many hours of sleep do the students in my class get on a school night?', 'How many hours did I sleep last night?'],
  ['How tall are the players on our school basketball team?', "How tall is our school's front door?"],
  ['How many pets do the families on my street have?', 'How many pets does my family have?'],
  ['How long does it take the students in my class to get to school?', 'How far is it from my house to the school?'],
  ['How many books did each student in grade 6 read this summer?', 'How many books are in the school library?'],
  ['How old are the people at the town pool today?', 'How old is my best friend?'],
  ['How much do the apples in this basket weigh?', 'How much does this basket of apples weigh?'],
  ['How many points did our team score in each game this season?', "How many points did our team score in last night's game?"],
  ['How long do the students in my class spend on homework each night?', 'How many minutes long is our math class?'],
  ['What were the high temperatures in our town each day last month?', 'What was the high temperature in our town yesterday?'],
  ['How many letters are in the first names of the students in my class?', 'How many letters are in my first name?'],
  ['How many brothers and sisters do the students in my grade have?', 'How many brothers and sisters does my teacher have?'],
  ['How long are the songs on my favorite album?', 'How many songs are on my favorite album?'],
  ['How many students are in each class at my school?', 'How many students are in my class?'],
  ['How much do the dogs at the animal shelter weigh?', 'How many dogs are at the animal shelter today?'],
  ['How far can the students in my class jump in a standing long jump?', 'What is the school record for the standing long jump?'],
  ['How many glasses of water do the students in my class drink each day?', 'How many glasses of water did I drink today?'],
  ['How long can the students in my class hold their breath?', 'How long did I hold my breath on my first try?'],
  ['How many seeds are in each apple in this bag?', 'How many apples are in this bag?'],
  ['How many pages are in the books on this shelf?', 'How many books are on this shelf?'],
  ['How many miles does each bus in our town drive in a day?', 'How many buses does our town have?'],
  ['How long are the movies playing at the theater this week?', 'What time does the first movie start today?'],
  ['How tall are the sunflowers in our school garden?', 'How tall is the tallest sunflower in our school garden?'],
  ['How many times can each student in my class jump rope without stopping?', 'How many jump ropes does the gym have?'],
  ['What do loaves of bread cost at the stores in our town?', 'What does a loaf of bread cost at the store on Main Street today?'],
  ['How many goals did each player on the soccer team score this season?', 'How many goals did the soccer team score this season?'],
  ['What are the shoe sizes of the students in my class?', 'What is my shoe size?'],
  ['How long are the fish that people caught at the lake this summer?', 'How many fish did I catch at the lake today?'],
  ['How many raisins are in each small box in this pack of raisins?', 'How many small boxes are in this pack of raisins?'],
  ['How many days did each light bulb in the test last before it burned out?', 'How many light bulbs are in our classroom?'],
  ['How fast can the students in my class run 100 meters?', 'What is the world record for running 100 meters?'],
  ['How many minutes do the students in my class spend outside each day?', 'How many minutes long is recess at our school?'],
  ['How much rain fell in our town in each month of last year?', 'How much rain fell in our town last Tuesday?'],
  ['How many hours a week do the teens in our town work at summer jobs?', 'How many hours did my sister work at her summer job this week?'],
];

const YES = 'Yes. Its answers will vary, so it takes data to answer it.';
const NO = 'No. It has a single answer, so there is no variability.';
const YES_NUMBER = 'Yes. Any question with a number for an answer is statistical.';
const NO_GROUP = "No. A question about a group can't be statistical.";

// ---------------------------------------------------------------------------
// Measures of center and variation (6.SP.A.3).

interface Measured {
  did: string;
  unit: string;
  values: string;
  typical: string;
  vary: string;
  most: string;
  count: string;
  center: [number, number];
  spread: [number, number];
}
const MEASURED: Measured[] = [
  { did: 'recorded how many minutes they read each day', unit: 'minutes', values: 'reading times', typical: 'A typical reading time for the class', vary: 'How much the reading times vary', most: 'The longest reading time', count: 'How many students recorded a time', center: [20, 45], spread: [5, 30] },
  { did: 'measured their heights in inches', unit: 'inches', values: 'heights', typical: 'A typical height for the class', vary: 'How much the heights vary', most: 'The height of the tallest student', count: 'How many students were measured', center: [52, 64], spread: [2, 12] },
  { did: 'recorded how many hours they slept last night', unit: 'hours', values: 'hours of sleep', typical: 'A typical amount of sleep for the class', vary: 'How much the hours of sleep vary', most: 'The most hours that anyone slept', count: 'How many students recorded their sleep', center: [7, 10], spread: [1, 4] },
  { did: 'recorded how many minutes it takes them to get to school', unit: 'minutes', values: 'travel times', typical: 'A typical travel time for the class', vary: 'How much the travel times vary', most: 'The longest travel time', count: 'How many students recorded a time', center: [10, 30], spread: [4, 20] },
  { did: 'counted how many dollars they saved last month', unit: 'dollars', values: 'amounts saved', typical: 'A typical amount saved by the class', vary: 'How much the amounts saved vary', most: 'The most money that anyone saved', count: 'How many students counted their savings', center: [10, 40], spread: [5, 30] },
  { did: 'counted how many push-ups they could do in one minute', unit: 'push-ups', values: 'push-up counts', typical: 'A typical push-up count for the class', vary: 'How much the push-up counts vary', most: 'The most push-ups that anyone did', count: 'How many students did push-ups', center: [15, 40], spread: [4, 25] },
];
const CENTERS = ['mean', 'median'];
// A range spans all the data, the interquartile range the middle half, and the mean absolute deviation is smaller still.
const SPREADS: [string, number][] = [
  ['range', 1],
  ['interquartile range', 0.6],
  ['mean absolute deviation', 0.4],
];

// ---------------------------------------------------------------------------
// Dot plots (6.SP.A.2, B.4): whole-number data on a line from lo to hi.

interface DotData {
  about: string;
  who: [string, string];
  unit: [string, string];
  lo: number;
  hi: number;
  atLeast: (k: number) => string;
  median: string;
  mode: string;
}
const DOTS: DotData[] = [
  { about: 'how many pets each student in a class has', who: ['student', 'students'], unit: ['pet', 'pets'], lo: 0, hi: 8, atLeast: (k) => `How many students have at least ${k} pets?`, median: 'What is the median number of pets?', mode: 'What number of pets is the most common?' },
  { about: 'how many hours each student in a class slept last night', who: ['student', 'students'], unit: ['hour', 'hours'], lo: 4, hi: 12, atLeast: (k) => `How many students slept at least ${k} hours?`, median: 'What is the median number of hours slept?', mode: 'What number of hours is the most common?' },
  { about: 'how many goals a soccer team scored in each game this season', who: ['game', 'games'], unit: ['goal', 'goals'], lo: 0, hi: 8, atLeast: (k) => `In how many games did the team score at least ${k} goals?`, median: 'What is the median number of goals in a game?', mode: 'What number of goals is the most common?' },
  { about: 'how many books each student in a club read last month', who: ['student', 'students'], unit: ['book', 'books'], lo: 0, hi: 10, atLeast: (k) => `How many students read at least ${k} books?`, median: 'What is the median number of books?', mode: 'What number of books is the most common?' },
  { about: 'the scores the students in a class got on a 10-point quiz', who: ['student', 'students'], unit: ['point', 'points'], lo: 2, hi: 10, atLeast: (k) => `How many students scored at least ${k} points?`, median: 'What is the median score?', mode: 'What score is the most common?' },
  { about: 'how many letters are in the first name of each student in a class', who: ['student', 'students'], unit: ['letter', 'letters'], lo: 2, hi: 10, atLeast: (k) => `How many students have at least ${k} letters in their first name?`, median: 'What is the median number of letters?', mode: 'What number of letters is the most common?' },
  { about: 'how many glasses of water each camper drank yesterday', who: ['camper', 'campers'], unit: ['glass', 'glasses'], lo: 1, hi: 9, atLeast: (k) => `How many campers drank at least ${k} glasses?`, median: 'What is the median number of glasses?', mode: 'What number of glasses is the most common?' },
  { about: 'the ages of the children at a summer camp', who: ['child', 'children'], unit: ['year', 'years'], lo: 6, hi: 14, atLeast: (k) => `How many children are at least ${k} years old?`, median: 'What is the median age?', mode: 'What age is the most common?' },
  { about: 'how many hits a baseball team got in each game this season', who: ['game', 'games'], unit: ['hit', 'hits'], lo: 0, hi: 10, atLeast: (k) => `In how many games did the team get at least ${k} hits?`, median: 'What is the median number of hits in a game?', mode: 'What number of hits is the most common?' },
];
const unitOf = (d: DotData, v: number) => `${v} ${v === 1 ? d.unit[0] : d.unit[1]}`;

/** The dot plot of `counts` (how many at lo, lo + 1, …). */
function dotPlot(d: DotData, counts: number[]): LinePlotFigure {
  const marks = counts.flatMap((count, at) => (count ? [{ at, count }] : []));
  return {
    kind: 'line-plot',
    from: d.lo,
    to: d.hi,
    parts: 1,
    marks,
    dots: true,
    description: `A dot plot of ${d.about}, from ${d.lo} to ${d.hi}. ${marks.map((m) => `${unitOf(d, d.lo + m.at)}: ${m.count} ${m.count === 1 ? 'dot' : 'dots'}.`).join(' ')}`,
  };
}
const dataOf = (d: DotData, counts: number[]) => counts.flatMap((n, i) => Array<number>(n).fill(d.lo + i));

// ---------------------------------------------------------------------------
// Histograms (6.SP.B.4): whole-number data in equal intervals.

interface Binned {
  about: string;
  label: string;
  countLabel: string;
  who: string;
  from: number;
  width: number;
  bins: number;
  span: (a: number, b: number) => string;
  atLeast: (a: number) => string;
}
const BINNED: Binned[] = [
  { about: 'the test scores of the students in two classes', label: 'Test score', countLabel: 'Number of students', who: 'students', from: 50, width: 10, bins: 5, span: (a, b) => `scored from ${a} to ${b}`, atLeast: (a) => `scored ${a} or more` },
  { about: 'how many minutes each student spent on homework last night', label: 'Minutes of homework', countLabel: 'Number of students', who: 'students', from: 0, width: 15, bins: 4, span: (a, b) => `spent ${a} to ${b} minutes on homework`, atLeast: (a) => `spent ${a} minutes or more on homework` },
  { about: 'the ages of the people at a concert', label: 'Age (years)', countLabel: 'Number of people', who: 'people', from: 10, width: 10, bins: 5, span: (a, b) => `are ${a} to ${b} years old`, atLeast: (a) => `are ${a} years old or older` },
  { about: 'the heights of the bean plants in a science class', label: 'Height (centimeters)', countLabel: 'Number of plants', who: 'plants', from: 0, width: 5, bins: 5, span: (a, b) => `are ${a} to ${b} centimeters tall`, atLeast: (a) => `are ${a} centimeters tall or taller` },
  { about: 'how many push-ups each student did in one minute', label: 'Push-ups in one minute', countLabel: 'Number of students', who: 'students', from: 0, width: 10, bins: 5, span: (a, b) => `did ${a} to ${b} push-ups`, atLeast: (a) => `did ${a} push-ups or more` },
  { about: 'the high temperatures in a town on some days in spring', label: 'High temperature (°F)', countLabel: 'Number of days', who: 'days', from: 40, width: 10, bins: 5, span: (a, b) => `had a high of ${a} to ${b} degrees`, atLeast: (a) => `had a high of ${a} degrees or more` },
];

function histogram(b: Binned, counts: number[]): HistogramFigure {
  const top = Math.max(...counts) + 1;
  return {
    kind: 'histogram',
    from: b.from,
    width: b.width,
    counts,
    step: 1,
    top,
    label: b.label,
    countLabel: b.countLabel,
    description: `A histogram of ${b.about}. ${counts.map((c, i) => `${b.from + i * b.width} to ${b.from + (i + 1) * b.width - 1}: ${c}.`).join(' ')}`,
  };
}

// ---------------------------------------------------------------------------
// Box plots (6.SP.B.4): five values, each on a numbered mark.

interface Boxed {
  about: string;
  label: string;
  who: string;
  from: number;
  to: number;
  step: number;
  atLeast: (v: number) => string;
  atMost: (v: number) => string;
  between: (a: number, b: number) => string;
}
const BOXED: Boxed[] = [
  { about: 'the scores of the grade 6 students on a math test', label: 'Test score', who: 'students', from: 40, to: 100, step: 5, atLeast: (v) => `scored ${v} or more`, atMost: (v) => `scored ${v} or less`, between: (a, b) => `scored from ${a} to ${b}` },
  { about: 'how many minutes it takes each student in a school to get there', label: 'Minutes to get to school', who: 'students', from: 0, to: 60, step: 5, atLeast: (v) => `take ${v} minutes or more`, atMost: (v) => `take ${v} minutes or less`, between: (a, b) => `take from ${a} to ${b} minutes` },
  { about: 'the heights of the players in a basketball league, in inches', label: 'Height (inches)', who: 'players', from: 50, to: 72, step: 2, atLeast: (v) => `are ${v} inches tall or taller`, atMost: (v) => `are ${v} inches tall or shorter`, between: (a, b) => `are from ${a} to ${b} inches tall` },
  { about: 'how many times each student jumped rope without stopping', label: 'Jumps without stopping', who: 'students', from: 0, to: 120, step: 10, atLeast: (v) => `jumped ${v} times or more`, atMost: (v) => `jumped ${v} times or fewer`, between: (a, b) => `jumped from ${a} to ${b} times` },
  { about: 'the weights of the dogs at an animal shelter, in pounds', label: 'Weight (pounds)', who: 'dogs', from: 0, to: 100, step: 10, atLeast: (v) => `weigh ${v} pounds or more`, atMost: (v) => `weigh ${v} pounds or less`, between: (a, b) => `weigh from ${a} to ${b} pounds` },
  { about: 'how many points a basketball team scored in each game this season', label: 'Points in a game', who: 'games', from: 30, to: 90, step: 5, atLeast: (v) => `had ${v} points or more`, atMost: (v) => `had ${v} points or fewer`, between: (a, b) => `had from ${a} to ${b} points` },
];

/** Five different marks, not evenly spaced. */
function fiveNumbers(r: Rng, b: Boxed): BoxPlotFigure['values'] {
  const marks = (b.to - b.from) / b.step;
  for (;;) {
    const at = sorted(r.shuffle(range(0, marks)).slice(0, 5));
    const gaps = at.slice(1).map((a, i) => a - at[i]!);
    if (new Set(gaps).size > 1) return at.map((a) => b.from + a * b.step) as BoxPlotFigure['values'];
  }
}
function boxPlot(b: Boxed, values: BoxPlotFigure['values']): BoxPlotFigure {
  const [min, q1, median, q3, max] = values;
  return {
    kind: 'box-plot',
    from: b.from,
    to: b.to,
    step: b.step,
    values,
    label: b.label,
    description: `A box plot of ${b.about}, on a number line from ${b.from} to ${b.to}. The left whisker starts at ${min}. The box runs from ${q1} to ${q3}, with a line at ${median}. The right whisker ends at ${max}.`,
  };
}

// ---------------------------------------------------------------------------
// Lists of data in words (6.SP.B.5).

interface Listed {
  intro: (n: number) => string;
  noun: string;
  lo: number;
  hi: number;
}
const LISTS: Listed[] = [
  { intro: (n) => `${cap(WORDS[n]!)} students in a book club counted the books they read last month:`, noun: 'number of books', lo: 0, hi: 12 },
  { intro: (n) => `A soccer team scored these numbers of goals in its last ${WORDS[n]} games:`, noun: 'number of goals', lo: 0, hi: 8 },
  { intro: (n) => `${cap(WORDS[n]!)} friends counted the coins in their pockets:`, noun: 'number of coins', lo: 0, hi: 15 },
  { intro: (n) => `The ages of ${WORDS[n]} children at a party are`, noun: 'age', lo: 3, hi: 12 },
  { intro: (n) => `${cap(WORDS[n]!)} bean plants in a science class grew to these heights, in centimeters:`, noun: 'height', lo: 4, hi: 30 },
  { intro: (n) => `${cap(WORDS[n]!)} students wrote down how many minutes they read last night:`, noun: 'number of minutes', lo: 10, hi: 60 },
  { intro: (n) => `${cap(WORDS[n]!)} students counted how many times they jumped rope without stopping:`, noun: 'number of jumps', lo: 10, hi: 90 },
  { intro: (n) => `The high temperatures in a town on ${WORDS[n]} days, in degrees Fahrenheit, were`, noun: 'high temperature', lo: 40, hi: 90 },
  { intro: (n) => `${cap(WORDS[n]!)} students got these scores on a spelling test:`, noun: 'score', lo: 50, hi: 100 },
];
const SMALL_LISTS = LISTS.filter((l) => l.hi <= 30);
const values = (r: Rng, l: Listed, n: number) => Array.from({ length: n }, () => r.int(l.lo, l.hi));
const inOrder = (xs: number[]) => sorted(xs).join(', ');
const unsortedOrder = (r: Rng, xs: number[]) => {
  for (;;) {
    const out = r.shuffle(xs);
    if (out.join() !== sorted(xs).join() && out.join() !== sorted(xs).reverse().join()) return out;
  }
};

export const statisticsFamilies: ItemFamily[] = [
  {
    ...questions,
    id: 'math-6-statistical-questions.which',
    standards: [std('A.1')],
    dok: 1,
    difficultyTier: 'easy',
    generate(r): FamilyItem {
      for (;;) {
        const i = r.int(0, PAIRS.length - 1);
        const [right, twin] = PAIRS[i]!;
        const others = r.shuffle(PAIRS.filter((_, j) => j !== i)).slice(0, 2).map((p) => p[1]);
        const wrong: [string, string, string] = [twin, others[0]!, others[1]!];
        // The statistical question mustn't stand out as the longest.
        if (Math.max(...wrong.map((w) => w.length)) < right.length - 6) continue;
        return {
          type: 'multiple_choice',
          prompt: 'Which question is a statistical question?',
          correct: right,
          wrong,
          explanation: `"${right}" is a statistical question: its answers will vary, so it takes data to answer it. Each of the others has a single answer, like "${twin}"`,
          hint: 'Which question would get many different answers, so that you need data to answer it?',
        };
      }
    },
  },
  {
    ...questions,
    id: 'math-6-statistical-questions.select',
    standards: [std('A.1')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const k = r.int(1, 3);
      const picked = r.shuffle(range(0, PAIRS.length - 1)).slice(0, 5);
      const correct = picked.slice(0, k).map((i) => PAIRS[i]![0]);
      const wrong = picked.slice(k).map((i) => PAIRS[i]![1]);
      return {
        type: 'multi_select',
        prompt: 'Which are statistical questions? Select all that apply.',
        correct,
        wrong,
        explanation: `${k === 1 ? `"${correct[0]}" is a statistical question: its answers vary.` : `${listedQuotes(correct)} are statistical questions: their answers vary.`} Each of the others has a single answer.`,
        hint: 'For each question, ask: would different people or things give different answers?',
      };
    },
  },
  {
    ...questions,
    id: 'math-6-statistical-questions.is-it',
    standards: [std('A.1')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const [statistical, single] = r.pick(PAIRS);
      const yes = r.int(0, 1) === 0;
      const asked = yes ? statistical : single;
      return {
        type: 'multiple_choice',
        prompt: `Is this a statistical question? "${asked}"`,
        correct: yes ? YES : NO,
        wrong: yes ? [NO, YES_NUMBER, NO_GROUP] : [YES, YES_NUMBER, NO_GROUP],
        explanation: yes
          ? `Yes. Its answers will vary, so you need data to answer it. A question with a single answer, such as "${single}", is not statistical.`
          : `No. It has a single answer, with no variability. A statistical question expects answers that vary, such as "${statistical}"`,
        hint: 'Would you get one answer, or many answers that vary?',
      };
    },
  },
  {
    ...questions,
    id: 'math-6-statistical-questions.center-or-variation',
    standards: [std('A.3')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const m = r.pick(MEASURED);
      const n = r.int(18, 30);
      const centerName = r.pick(CENTERS);
      const [spreadName, scale] = r.pick(SPREADS);
      for (;;) {
        const a = r.int(...m.center);
        const b = Math.max(1, Math.round(r.int(...m.spread) * scale));
        if (b >= a || a === n || b === n) continue;
        const askCenter = r.int(0, 1) === 0;
        const [name, value] = askCenter ? [centerName, a] : [spreadName, b];
        return {
          type: 'multiple_choice',
          prompt: `Each of the ${n} students in a class ${m.did}. The ${centerName} is ${a} ${m.unit}, and the ${spreadName} is ${b} ${m.unit}. What does the ${name}, ${value} ${m.unit}, tell you?`,
          correct: askCenter ? m.typical : m.vary,
          wrong: [askCenter ? m.vary : m.typical, m.most, m.count],
          explanation: askCenter
            ? `The ${name} is a measure of center. It sums up all the ${m.values} with one typical value.`
            : `The ${name} is a measure of variation. It tells with one number how much the ${m.values} vary.`,
          hint: `Is the ${name} a measure of center or a measure of variation?`,
        };
      }
    },
  },
  {
    ...displays,
    id: 'math-6-data-displays.dot-plot',
    standards: [std('A.2'), std('B.4')],
    dok: 1,
    difficultyTier: 'easy',
    generate(r): FamilyItem {
      const d = r.pick(DOTS);
      const ask = r.pick(['total', 'at-least', 'range', 'mode', 'median'] as const);
      for (;;) {
        const vals = sorted(r.shuffle(range(d.lo, d.hi)).slice(0, r.int(4, 6)));
        const counts = range(d.lo, d.hi).map((v) => (vals.includes(v) ? r.int(1, 6) : 0));
        const data = dataOf(d, counts);
        const figure = dotPlot(d, counts);
        const lead = `The dot plot shows ${d.about}.`;
        const stacks = figure.marks.map((m) => m.count);
        if (ask === 'total') {
          return {
            type: 'fill_blank',
            prompt: `${lead} How many ${d.who[1]} does it show?`,
            answer: data.length,
            explanation: `Each dot is one ${d.who[0]}. Add the dots: ${stacks.join(' + ')} = ${data.length}.`,
            hint: `Each dot stands for one ${d.who[0]}. How many dots are there?`,
            figure,
          };
        }
        if (ask === 'at-least') {
          const k = vals[r.int(1, vals.length - 1)]!;
          const above = figure.marks.filter((m) => d.lo + m.at >= k).map((m) => m.count);
          const answer = sum(above);
          return {
            type: 'fill_blank',
            prompt: `${lead} ${d.atLeast(k)}`,
            answer,
            explanation: `Count the dots at ${k} and above: ${above.length === 1 ? `${answer}` : `${above.join(' + ')} = ${answer}`}.`,
            hint: 'Count the dots at that number and at every number above it.',
            figure,
          };
        }
        if (ask === 'range') {
          const [min, max] = [vals[0]!, vals.at(-1)!];
          return {
            type: 'fill_blank',
            prompt: `${lead} What is the range of the data?`,
            answer: max - min,
            explanation: `The data go from ${min} to ${max}, so the range is ${max} − ${min} = ${max - min}.`,
            hint: 'Subtract the smallest value from the largest.',
            figure,
          };
        }
        if (ask === 'mode') {
          const most = Math.max(...counts);
          if (counts.filter((c) => c === most).length > 1) continue;
          const mode = d.lo + counts.indexOf(most);
          return {
            type: 'fill_blank',
            prompt: `${lead} ${d.mode}`,
            answer: mode,
            explanation: `${cap(unitOf(d, mode))} has the most dots, ${most}, so it is the most common.`,
            hint: 'Which value has the tallest stack of dots?',
            figure,
          };
        }
        const median = medianOf(data);
        if (!Number.isInteger(median)) continue;
        const n = data.length;
        const s = sorted(data);
        return {
          type: 'fill_blank',
          prompt: `${lead} ${d.median}`,
          answer: median,
          explanation:
            n % 2
              ? `There are ${n} dots. Counting from the left, the middle one is dot ${(n + 1) / 2}, at ${median}.`
              : `There are ${n} dots. Counting from the left, the middle two are dots ${n / 2} and ${n / 2 + 1}, at ${s[n / 2 - 1]} and ${s[n / 2]}, so the median is ${median}.`,
          hint: 'Count the dots from the left until you reach the middle.',
          figure,
        };
      }
    },
  },
  {
    ...displays,
    id: 'math-6-data-displays.outlier',
    standards: [std('A.2')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const d = r.pick(DOTS);
      for (;;) {
        const len = r.int(4, 5);
        const high = r.int(0, 1) === 0;
        // The cluster runs from c to c + len − 1, and the outlier is at least 4 past it.
        const c = high ? r.int(d.lo, d.hi - len - 3) : r.int(d.lo + 4, d.hi - len + 1);
        const o = high ? r.int(c + len + 3, d.hi) : r.int(d.lo, c - 4);
        const counts = range(d.lo, d.hi).map((v) => (v === o ? 1 : v >= c && v < c + len ? r.int(1, 5) : 0));
        const cluster = counts.map((n, i) => (i + d.lo >= c && i + d.lo < c + len ? n : 0));
        const most = Math.max(...cluster);
        const peak = d.lo + cluster.indexOf(most);
        const far = high ? c : c + len - 1;
        if (cluster.filter((n) => n === most).length > 1 || peak === far || peak === (high ? c + len - 1 : c)) continue;
        const data = dataOf(d, counts);
        if (outliers(data).join() !== String(o)) continue;
        const gap = high ? r.int(c + len, o - 1) : r.int(o + 1, c - 1);
        return {
          type: 'multiple_choice',
          prompt: `The dot plot shows ${d.about}. Which value is an outlier, far from the rest of the data?`,
          correct: unitOf(d, o),
          wrong: [unitOf(d, peak), unitOf(d, gap), unitOf(d, far)],
          explanation: `Most of the data are from ${c} to ${unitOf(d, c + len - 1)}. ${cap(unitOf(d, o))} is far from them, with a gap in between, so it is an outlier.`,
          hint: 'Look for a value that sits far away from the rest of the dots.',
          figure: dotPlot(d, counts),
        };
      }
    },
  },
  {
    ...displays,
    id: 'math-6-data-displays.histogram',
    standards: [std('B.4')],
    dok: 1,
    difficultyTier: 'easy',
    generate(r): FamilyItem {
      const b = r.pick(BINNED);
      const ask = r.pick(['bin', 'at-least', 'total', 'more'] as const);
      for (;;) {
        const counts = Array.from({ length: b.bins }, () => r.int(0, 9));
        if (Math.max(...counts) < 4 || counts.filter((c) => c === 0).length > 1) continue;
        const figure = histogram(b, counts);
        const lo = (i: number) => b.from + i * b.width;
        const hi = (i: number) => lo(i + 1) - 1;
        const lead = `The histogram shows ${b.about}.`;
        if (ask === 'bin') {
          const i = r.int(0, b.bins - 1);
          return {
            type: 'fill_blank',
            prompt: `${lead} How many ${b.who} ${b.span(lo(i), hi(i))}?`,
            answer: counts[i]!,
            explanation: `The bar for ${lo(i)} to ${hi(i)} reaches ${counts[i]}, so ${counts[i]} ${b.who} ${b.span(lo(i), hi(i))}.`,
            hint: 'Find the bar for that interval, then read its height on the scale.',
            figure,
          };
        }
        if (ask === 'at-least') {
          const i = r.int(1, b.bins - 2);
          const bars = counts.slice(i);
          if (sum(bars) === 0) continue;
          return {
            type: 'fill_blank',
            prompt: `${lead} How many ${b.who} ${b.atLeast(lo(i))}?`,
            answer: sum(bars),
            explanation: `Add the bars from ${lo(i)} up: ${bars.join(' + ')} = ${sum(bars)}.`,
            hint: 'Which bars start at that number or above? Add their heights.',
            figure,
          };
        }
        if (ask === 'total') {
          return {
            type: 'fill_blank',
            prompt: `${lead} How many ${b.who} does it show in all?`,
            answer: sum(counts),
            explanation: `Each bar counts the ${b.who} in its interval. Add them all: ${counts.join(' + ')} = ${sum(counts)}.`,
            hint: 'Read the height of every bar, then add.',
            figure,
          };
        }
        const [i, j] = r.shuffle(range(0, b.bins - 1));
        if (counts[i!]! <= counts[j!]!) continue;
        const d = counts[i!]! - counts[j!]!;
        return {
          type: 'fill_blank',
          prompt: `${lead} How many more ${b.who} ${b.span(lo(i!), hi(i!))} than ${b.span(lo(j!), hi(j!))}?`,
          answer: d,
          explanation: `The bar for ${lo(i!)} to ${hi(i!)} reaches ${counts[i!]}, and the bar for ${lo(j!)} to ${hi(j!)} reaches ${counts[j!]}. ${counts[i!]} − ${counts[j!]} = ${d}.`,
          hint: 'Read the heights of both bars, then subtract.',
          figure,
        };
      }
    },
  },
  {
    ...displays,
    id: 'math-6-data-displays.box-plot',
    standards: [std('B.4')],
    dok: 1,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const b = r.pick(BOXED);
      const values = fiveNumbers(r, b);
      const [min, q1, median, q3, max] = values;
      const ask = r.pick(['median', 'range', 'interquartile range', 'lower quartile', 'upper quartile'] as const);
      const said = {
        median: [median, `The median is the line inside the box, at ${median}.`, 'Look for the line inside the box.'],
        range: [max - min, `The whiskers run from ${min} to ${max}, so the range is ${max} − ${min} = ${max - min}.`, 'Find where the whiskers start and end, then subtract.'],
        'interquartile range': [q3 - q1, `The box runs from the lower quartile, ${q1}, to the upper quartile, ${q3}, so the interquartile range is ${q3} − ${q1} = ${q3 - q1}.`, 'Find where the box starts and ends, then subtract.'],
        'lower quartile': [q1, `The lower quartile is the left edge of the box, at ${q1}.`, 'Which edge of the box marks the lower quartile?'],
        'upper quartile': [q3, `The upper quartile is the right edge of the box, at ${q3}.`, 'Which edge of the box marks the upper quartile?'],
      } as const;
      const [answer, explanation, hint] = said[ask];
      return {
        type: 'fill_blank',
        prompt: `The box plot shows ${b.about}. What is the ${ask}?`,
        answer,
        explanation,
        hint,
        figure: boxPlot(b, values),
      };
    },
  },
  {
    ...displays,
    id: 'math-6-data-displays.box-plot-percent',
    standards: [std('B.4')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const b = r.pick(BOXED);
      const values = fiveNumbers(r, b);
      // Which of the five values the condition runs between, in quarters of the data.
      const [from, to] = r.pick([
        [3, 4], [0, 1], [2, 4], [0, 2], [1, 3], [1, 4], [0, 3], [0, 4], [1, 2], [2, 3],
      ] as const);
      const [a, z] = [values[from], values[to]];
      const phrase = from === 0 && to < 4 ? b.atMost(z) : to === 4 && from > 0 ? b.atLeast(a) : b.between(a, z);
      const quarters = to - from;
      const percent = `${25 * quarters}%`;
      return {
        type: 'multiple_choice',
        prompt: `The box plot shows ${b.about}. About what percent of the ${b.who} ${phrase}?`,
        correct: percent,
        wrong: ['25%', '50%', '75%', '100%'].filter((p) => p !== percent) as [string, string, string],
        explanation: `The five numbers of a box plot split the data into four parts, each with about 25% of the data. From ${a} to ${z} is ${WORDS[quarters]} of those parts, so about ${percent}.`,
        hint: 'The whiskers and the two halves of the box split the data into four parts. About what percent is in each part?',
        figure: boxPlot(b, values),
      };
    },
  },
  {
    ...summaries,
    id: 'math-6-data-summaries.mean',
    standards: [std('B.5')],
    dok: 1,
    difficultyTier: 'easy',
    generate(r): FamilyItem {
      const l = r.pick(LISTS);
      const n = r.int(4, 8);
      for (;;) {
        const xs = values(r, l, n);
        if (sum(xs) % n !== 0 || new Set(xs).size < 3) continue;
        const mean = sum(xs) / n;
        return {
          type: 'fill_blank',
          prompt: `${l.intro(n)} ${listed(xs)}. What is the mean ${l.noun}?`,
          answer: mean,
          explanation: `Add the values: ${xs.join(' + ')} = ${sum(xs)}. There are ${n} values, so the mean is ${sum(xs)} ÷ ${n} = ${mean}.`,
          hint: 'Add all the values, then divide by how many values there are.',
        };
      }
    },
  },
  {
    ...summaries,
    id: 'math-6-data-summaries.median',
    standards: [std('B.5')],
    dok: 1,
    difficultyTier: 'easy',
    generate(r): FamilyItem {
      const l = r.pick(LISTS);
      const n = r.int(5, 10);
      for (;;) {
        const raw = values(r, l, n);
        if (new Set(raw).size < 3) continue;
        const xs = unsortedOrder(r, raw);
        const median = medianOf(xs);
        // The middle of the list as written isn't the median.
        if (!Number.isInteger(median) || (n % 2 === 1 && xs[n >> 1] === median)) continue;
        const s = sorted(xs);
        return {
          type: 'fill_blank',
          prompt: `${l.intro(n)} ${listed(xs)}. What is the median ${l.noun}?`,
          answer: median,
          explanation:
            n % 2
              ? `In order: ${inOrder(xs)}. The middle value is ${median}.`
              : `In order: ${inOrder(xs)}. The two middle values are ${s[n / 2 - 1]} and ${s[n / 2]}, so the median is halfway between them: (${s[n / 2 - 1]} + ${s[n / 2]}) ÷ 2 = ${median}.`,
          hint: 'Put the values in order first. Then find the middle.',
        };
      }
    },
  },
  {
    ...summaries,
    id: 'math-6-data-summaries.mad',
    standards: [std('B.5')],
    dok: 2,
    difficultyTier: 'hard',
    generate(r): FamilyItem {
      const l = r.pick(SMALL_LISTS);
      const n = r.int(4, 6);
      for (;;) {
        const xs = values(r, l, n);
        if (sum(xs) % n !== 0) continue;
        const mean = sum(xs) / n;
        const devs = xs.map((x) => Math.abs(x - mean));
        if (sum(devs) % n !== 0 || sum(devs) === 0) continue;
        const mad = sum(devs) / n;
        return {
          type: 'fill_blank',
          prompt: `${l.intro(n)} ${listed(xs)}. What is the mean absolute deviation of the data?`,
          answer: mad,
          explanation: `The mean is ${sum(xs)} ÷ ${n} = ${mean}. The distances of the values from ${mean} are ${listed(devs)}. Add them: ${devs.join(' + ')} = ${sum(devs)}. Then ${sum(devs)} ÷ ${n} = ${mad}.`,
          hint: 'Find the mean first. Then find how far each value is from it, and find the mean of those distances.',
        };
      }
    },
  },
  {
    ...summaries,
    id: 'math-6-data-summaries.iqr',
    standards: [std('B.5')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const l = r.pick(LISTS);
      const n = r.pick([8, 10]);
      for (;;) {
        const raw = values(r, l, n);
        if (new Set(raw).size < 4) continue;
        const xs = unsortedOrder(r, raw);
        const [q1, q3] = quartiles(xs);
        if (!Number.isInteger(q1) || !Number.isInteger(q3) || q3 === q1) continue;
        const s = sorted(xs);
        const half = (part: number[], q: number) => (n === 10 ? `${q}` : `(${part[1]} + ${part[2]}) ÷ 2 = ${q}`);
        const lower = s.slice(0, n / 2);
        const upper = s.slice(n / 2);
        return {
          type: 'fill_blank',
          prompt: `${l.intro(n)} ${listed(xs)}. What is the interquartile range of the data?`,
          answer: q3 - q1,
          explanation: `In order: ${inOrder(xs)}. The lower half is ${lower.join(', ')}, and its median, the lower quartile, is ${half(lower, q1)}. The upper half is ${upper.join(', ')}, and its median, the upper quartile, is ${half(upper, q3)}. The interquartile range is ${q3} − ${q1} = ${q3 - q1}.`,
          hint: 'Put the values in order. Find the median of the lower half and of the upper half.',
        };
      }
    },
  },
  {
    ...summaries,
    id: 'math-6-data-summaries.best-center',
    standards: [std('B.5')],
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const l = r.pick(LISTS.filter((x) => x.hi - x.lo >= 26));
      const n = r.int(6, 8);
      for (;;) {
        const high = r.int(0, 2) > 0;
        const width = Math.max(3, Math.floor((l.hi - l.lo) / 4));
        const start = high ? r.int(l.lo, l.lo + width) : r.int(l.hi - 2 * width, l.hi - width);
        const rest = Array.from({ length: n - 1 }, () => r.int(start, start + width));
        const o = high ? r.int(start + 2 * width + 3, l.hi) : r.int(l.lo, start - width - 3);
        if (o < l.lo || o > l.hi) continue;
        const xs = r.shuffle([...rest, o]);
        const mean = sum(xs) / n;
        const median = medianOf(xs);
        if (!Number.isInteger(mean) || !Number.isInteger(median) || Math.abs(mean - median) < 2) continue;
        if (outliers(xs).join() !== String(o)) continue;
        const way = high ? 'up' : 'down';
        return {
          type: 'multiple_choice',
          prompt: `${l.intro(n)} ${listed(xs)}. The mean is ${mean}, and the median is ${median}. Which better describes a typical ${l.noun}?`,
          correct: `The median. The outlier, ${o}, pulls the mean away from most values.`,
          wrong: [
            'The mean. It is found by using every value in the data set.',
            `The median. It is ${median < mean ? 'smaller' : 'larger'} than the mean, so it is more typical.`,
            `The mean. It is ${mean > median ? 'larger' : 'smaller'} than the median, so it is more typical.`,
          ],
          explanation: `${o} is far from the other values. It pulls the mean ${way} to ${mean}, while the median, ${median}, stays among most of the values. So the median better describes a typical ${l.noun}.`,
          hint: 'Is any value far from the rest? Which measure does a value like that pull the most?',
        };
      }
    },
  },
];
