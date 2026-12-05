/**
 * Grade 6 expressions, equations and inequalities, built to the item specs in
 * content/specs/math/6/EE.md:
 * - math-6-variable-expressions: CCSS 6.EE.A.2 and 6.EE.B.6, writing, reading
 *   and evaluating expressions with letters;
 * - math-6-equivalent-expressions: CCSS 6.EE.A.3 and 6.EE.A.4;
 * - math-6-inequalities: CCSS 6.EE.B.8, x > c and x < c;
 * - math-6-dependent-variables: CCSS 6.EE.C.9, two quantities that change
 *   together, in tables, equations and graphs.
 * Coefficients are whole numbers; rational coefficients are grade 7
 * (7.EE.A.1). Wrong options come from the misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import { gridFigure } from './math-5-coordinate-grid.js';
import type { Rng } from './rng.js';
import { gcd } from './math-5-fractions.js';

const EE2 = 'CCSS.MATH.CONTENT.6.EE.A.2';
const EE3 = 'CCSS.MATH.CONTENT.6.EE.A.3';
const EE4 = 'CCSS.MATH.CONTENT.6.EE.A.4';
const EE6 = 'CCSS.MATH.CONTENT.6.EE.B.6';
const EE8 = 'CCSS.MATH.CONTENT.6.EE.B.8';
const EE9 = 'CCSS.MATH.CONTENT.6.EE.C.9';

const base = { version: 1, subject: 'math' as const, gradeLevel: '6' };
const variables = { ...base, skillId: 'math-6-variable-expressions' };
const equivalent = { ...base, skillId: 'math-6-equivalent-expressions' };
const inequalities = { ...base, skillId: 'math-6-inequalities', standards: [EE8] };
const dependent = { ...base, skillId: 'math-6-dependent-variables', standards: [EE9] };

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];
const LETTERS = ['x', 'y', 'n', 'm', 'p', 'k', 'w'];
const SQUARED = '²';
const CUBED = '³';

/** 3x, or x for a coefficient of 1. */
const term = (k: number, v: string) => (k === 1 ? v : `${k}${v}`);
/** "an 8-dollar fee", "a 12-dollar fee". */
const an = (n: number) => (/^(8|11|18)/.test(String(n)) ? 'an' : 'a');
/** −7 with a real minus sign. */
const signed = (n: number) => (n < 0 ? `−${-n}` : String(n));
const distinctTexts = (texts: string[]) => new Set(texts).size === texts.length;
const two = (r: Rng): [string, string] => {
  const [v, w] = r.shuffle(LETTERS);
  return [v!, w!];
};

const PHRASES: { say: (v: string, k: number, m: number) => string; right: (v: string, k: number, m: number) => string; wrong: (v: string, k: number, m: number) => string[]; note: (v: string, k: number) => string }[] = [
  { say: (v, k) => `${k} more than ${v}`, right: (v, k) => `${v} + ${k}`, wrong: (v, k) => [`${k}${v}`, `${v} − ${k}`, `${k} − ${v}`], note: (v, k) => `Start with ${v} and add ${k}.` },
  { say: (v, k) => `${k} less than ${v}`, right: (v, k) => `${v} − ${k}`, wrong: (v, k) => [`${k} − ${v}`, `${v} + ${k}`, `${v} ÷ ${k}`], note: (v, k) => `Start with ${v} and take ${k} away, so ${v} comes first, even though the words say ${k} first.` },
  { say: (v, k) => `${v} subtracted from ${k}`, right: (v, k) => `${k} − ${v}`, wrong: (v, k) => [`${v} − ${k}`, `${k} + ${v}`, `${k}${v}`], note: (v, k) => `Start with ${k} and take ${v} away, so ${k} comes first.` },
  { say: (v, k) => `the product of ${k} and ${v}`, right: (v, k) => `${k}${v}`, wrong: (v, k) => [`${k} + ${v}`, `${v} ÷ ${k}`, `${v} − ${k}`], note: (v, k) => `A product is the result of multiplying, and ${k}${v} means ${k} × ${v}.` },
  { say: (v, k) => `${v} divided by ${k}`, right: (v, k) => `${v} ÷ ${k}`, wrong: (v, k) => [`${k} ÷ ${v}`, `${k}${v}`, `${v} − ${k}`], note: (v) => `${v} is the number being divided, so it comes first.` },
  { say: (v, k, m) => `${k} times the sum of ${v} and ${m}`, right: (v, k, m) => `${k}(${v} + ${m})`, wrong: (v, k, m) => [`${k}${v} + ${m}`, `${k} + ${v} + ${m}`, `${m}(${v} + ${k})`], note: (v, k) => `The whole sum of ${v} and the other number is multiplied by ${k}, so the sum goes in parentheses.` },
  { say: (v, k, m) => `the sum of ${k} times ${v} and ${m}`, right: (v, k, m) => `${k}${v} + ${m}`, wrong: (v, k, m) => [`${k}(${v} + ${m})`, `${k} + ${v} + ${m}`, `${m}${v} + ${k}`], note: (v, k) => `Only ${v} is multiplied by ${k}; then the product is added to the other number.` },
];

const DESCRIBE = ['a sum of two terms', 'a difference of two terms', 'a product of two factors', 'a quotient of two expressions'] as const;

type Story = { text: (name: string, k: number, m: number) => string; v: string; right: (k: number, m: number) => string; wrong: (k: number, m: number) => string[]; why: (k: number, m: number) => string };
const STORIES: Story[] = [
  {
    v: 't',
    text: (name, k, m) => `Movie tickets cost t dollars each. ${name} buys ${k} tickets and pays ${an(m)} ${m}-dollar booking fee. Which expression gives the total cost in dollars?`,
    right: (k, m) => `${k}t + ${m}`,
    wrong: (k, m) => [`${k}(t + ${m})`, `${m}t + ${k}`, `t + ${k} + ${m}`],
    why: (k, m) => `${k} tickets at t dollars each cost ${k}t dollars. The fee is added once, not once per ticket: ${k}t + ${m}.`,
  },
  {
    v: 'c',
    text: (_, k, m) => `A gym charges c dollars a month, plus ${an(m)} ${m}-dollar fee to join. Which expression gives the cost of joining and going for ${k} months?`,
    right: (k, m) => `${k}c + ${m}`,
    wrong: (k, m) => [`${k}(c + ${m})`, `${m}c + ${k}`, `c + ${k} + ${m}`],
    why: (k, m) => `${k} months at c dollars a month cost ${k}c dollars. The joining fee is paid once: ${k}c + ${m}.`,
  },
  {
    v: 's',
    text: (name, k, m) => `${name} has s stickers, gives ${m} of them away, and shares the rest equally among ${k} friends. Which expression gives the number each friend gets?`,
    right: (k, m) => `(s − ${m}) ÷ ${k}`,
    wrong: (k, m) => [`s − ${m} ÷ ${k}`, `s ÷ ${k} − ${m}`, `${k}(s − ${m})`],
    why: (k, m) => `First ${m} are given away, leaving s − ${m}. Then that whole amount is shared by ${k}, so it goes in parentheses: (s − ${m}) ÷ ${k}. Without them, only ${m} would be divided.`,
  },
  {
    v: 'd',
    text: (name, k, m) => `${name} has ${m} dollars and saves d dollars every week. Which expression gives the dollars ${name} will have after ${k} weeks?`,
    right: (k, m) => `${m} + ${k}d`,
    wrong: (k, m) => [`${k}(${m} + d)`, `${m}d + ${k}`, `${m} + d + ${k}`],
    why: (k, m) => `Saving d dollars for ${k} weeks adds ${k}d dollars to the ${m} dollars already there: ${m} + ${k}d.`,
  },
  {
    v: 'p',
    text: (_, k, m) => `${k} friends share the cost of a p-dollar pizza and ${an(m)} ${m}-dollar tip equally. Which expression gives each friend's share in dollars?`,
    right: (k, m) => `(p + ${m}) ÷ ${k}`,
    wrong: (k, m) => [`p + ${m} ÷ ${k}`, `${k}(p + ${m})`, `p ÷ ${k} + ${m}`],
    why: (k, m) => `The total is the pizza and the tip, p + ${m}, and the whole total is split ${k} ways: (p + ${m}) ÷ ${k}.`,
  },
  {
    v: 'a',
    text: (name, k, m) => `${name} is a years old, and ${name}'s aunt is ${k} times as old. Which expression gives the aunt's age ${m} years from now?`,
    right: (k, m) => `${k}a + ${m}`,
    wrong: (k, m) => [`${k}(a + ${m})`, `a + ${k} + ${m}`, `${k}a − ${m}`],
    why: (k, m) => `The aunt is ${k}a years old now. In ${m} years she will be ${m} years older: ${k}a + ${m}.`,
  },
];

const CONSTRAINTS: { text: (c: string) => string; v: string; dir: '>' | '<'; range: [number, number] }[] = [
  { text: (c) => `A ride is only for people taller than ${c} inches. Which inequality shows the heights h, in inches, of people who can ride?`, v: 'h', dir: '>', range: [40, 60] },
  { text: (c) => `A bag flies free if it weighs less than ${c} pounds. Which inequality shows the weights w, in pounds, of bags that fly free?`, v: 'w', dir: '<', range: [30, 70] },
  { text: (c) => `Children younger than ${c} eat free. Which inequality shows the ages a of children who eat free?`, v: 'a', dir: '<', range: [3, 12] },
  { text: (c) => `A team needs more than ${c} points to win. Which inequality shows the scores s that win?`, v: 's', dir: '>', range: [10, 99] },
  { text: (c) => `A freezer must stay colder than ${c}°C. Which inequality shows the temperatures t, in °C, that are cold enough?`, v: 't', dir: '<', range: [-20, -5] },
  { text: (c) => `All day the temperature stayed above ${c}°F. Which inequality shows the temperatures t, in °F, that day?`, v: 't', dir: '>', range: [-10, 40] },
  { text: (c) => `A small elevator can only carry a load lighter than ${c} kilograms. Which inequality shows the loads L, in kilograms, it can carry?`, v: 'L', dir: '<', range: [300, 900] },
];

/** A number for an inequality: whole numbers and halves, with a real minus sign. */
const half = (x: number) => (x < 0 ? '−' : '') + (Number.isInteger(x) ? String(Math.abs(x)) : `${Math.floor(Math.abs(x))}.5`);

const RATES: { text: (k: number) => string; ind: [string, string]; dep: [string, string]; rate: string }[] = [
  { text: (k) => `A plumber charges ${k} dollars for each hour of work. Let h be the number of hours and c the total charge in dollars.`, ind: ['h', 'the number of hours'], dep: ['c', 'the total charge'], rate: 'the charge for one hour' },
  { text: (k) => `A car travels ${k} miles every hour. Let t be the number of hours and d the distance in miles.`, ind: ['t', 'the number of hours'], dep: ['d', 'the distance'], rate: 'the miles in one hour' },
  { text: (k) => `Pencils cost ${k} cents each. Let n be the number of pencils and p the total price in cents.`, ind: ['n', 'the number of pencils'], dep: ['p', 'the total price'], rate: 'the price of one pencil' },
  { text: (k) => `A plant grows ${k} millimeters each week. Let g be how much it has grown, in millimeters, after w weeks.`, ind: ['w', 'the number of weeks'], dep: ['g', 'how much it has grown'], rate: 'the growth in one week' },
  { text: (k) => `A tank drains ${k} liters every minute. Let L be the liters drained after m minutes.`, ind: ['m', 'the number of minutes'], dep: ['L', 'the liters drained'], rate: 'the liters in one minute' },
];

const SUMS: { text: (k: number) => string; ind: string; dep: string }[] = [
  { text: (k) => `Mia is ${k} years older than her brother. Let b be her brother's age and a be Mia's age.`, ind: 'b', dep: 'a' },
  { text: (k) => `A taxi ride costs the meter amount plus ${an(k)} ${k}-dollar fee. Let f be the meter amount and T the total cost, both in dollars.`, ind: 'f', dep: 'T' },
  { text: (k) => `A bus always leaves ${k} minutes after the train arrives. Let r be the minute the train arrives and b the minute the bus leaves.`, ind: 'r', dep: 'b' },
];

type Rule = { times: boolean; k: number };
const apply = (rule: Rule, x: number) => (rule.times ? rule.k * x : x + rule.k);
const ruleText = (rule: Rule, x: string, y: string) => (rule.times ? `${y} = ${rule.k}${x}` : `${y} = ${x} + ${rule.k}`);

/** The equation for a rule, and three that don't fit: the inverse, the other kind of rule, and one that fits only the first pair. */
function ruleChoices(rule: Rule, x: string, y: string, first: [number, number]): [string, string[]] | null {
  const right = ruleText(rule, x, y);
  const [x1, y1] = first;
  const pool = rule.times
    ? [`${x} = ${rule.k}${y}`, `${y} = ${x} + ${rule.k}`, ...(y1 - x1 > 0 && y1 - x1 !== rule.k ? [`${y} = ${x} + ${y1 - x1}`] : []), `${y} = ${x} ÷ ${rule.k}`]
    : [`${x} = ${y} + ${rule.k}`, `${y} = ${rule.k}${x}`, `${y} = ${x} − ${rule.k}`, ...(x1 > 0 && y1 % x1 === 0 && y1 / x1 > 1 && y1 / x1 !== rule.k ? [`${y} = ${y1 / x1}${x}`] : [])];
  const wrong = pool.filter((t, i) => t !== right && pool.indexOf(t) === i);
  return wrong.length >= 3 ? [right, wrong] : null;
}

/** Four inputs from lo to hi, smallest first. */
const fourFrom = (r: Rng, lo: number, hi: number) =>
  r
    .shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i))
    .slice(0, 4)
    .sort((a, b) => a - b);

export const expressionFamilies: ItemFamily[] = [
  {
    ...variables,
    standards: [EE2],
    id: 'math-6-variable-expressions.words-to-expression',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['expressions', 'variables'],
    generate(r): FamilyItem {
      for (;;) {
        const phrase = r.pick(PHRASES);
        const v = r.pick(LETTERS);
        const [k, m] = [r.int(2, 12), r.int(2, 12)];
        if (k === m) continue;
        return {
          type: 'multiple_choice',
          prompt: `Which expression means "${phrase.say(v, k, m)}"?`,
          correct: phrase.right(v, k, m),
          wrong: phrase.wrong(v, k, m) as [string, string, string],
          explanation: `"${phrase.say(v, k, m)}" is written ${phrase.right(v, k, m)}. ${phrase.note(v, k)}`,
          hint: 'Which operation do the words name? What does it act on first?',
        };
      }
    },
  },
  {
    ...variables,
    standards: [EE2],
    id: 'math-6-variable-expressions.parts',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['expressions', 'terms', 'coefficients'],
    generate(r): FamilyItem {
      for (;;) {
        const [v, w] = two(r);
        const kind = r.int(0, 2);
        if (kind === 0) {
          const [a, b, k] = [r.int(2, 12), r.int(2, 12), r.int(2, 20)];
          const wrong = [a, k, a + b].map(String);
          if (!distinctTexts([String(b), ...wrong])) continue;
          const expr = `${a}${v} + ${b}${w} + ${k}`;
          return {
            type: 'multiple_choice',
            prompt: `What is the coefficient of ${w} in ${expr}?`,
            correct: String(b),
            wrong: wrong as [string, string, string],
            explanation: `A coefficient is the number that multiplies a variable. In the term ${b}${w}, ${b} multiplies ${w}, so the coefficient of ${w} is ${b}. ${a} is the coefficient of ${v}, and ${k} is a constant term.`,
            hint: `Find the term that has ${w} in it.`,
          };
        }
        if (kind === 1) {
          const count = r.int(2, 4);
          const terms = r.shuffle([term(r.int(2, 9), v), String(r.int(2, 20)), term(r.int(2, 9), w), `${r.int(2, 9)}${v}${SQUARED}`]).slice(0, count);
          const expr = terms.map((t, i) => (i === 0 ? t : `${r.pick(['+', '−'])} ${t}`)).join(' ');
          // Counting each number and letter as a term, and one off either way.
          const symbols = terms.reduce((s, t) => s + (/^\d+$/.test(t) ? 1 : /^\d/.test(t) ? 2 : 1), 0);
          const wrong = [...new Set([symbols, count - 1, count + 1, count + 2])].filter((n) => n !== count && n > 0).slice(0, 3).map(String);
          if (wrong.length < 3) continue;
          return {
            type: 'multiple_choice',
            prompt: `How many terms does ${expr} have?`,
            correct: String(count),
            wrong: wrong as [string, string, string],
            explanation: `Terms are the parts that are added or subtracted. ${expr} has ${count}: ${terms.join(', ')}. A number and a letter written together, like ${terms.find((t) => /^\d+[a-z]/.test(t)) ?? `3${v}`}, are one term.`,
            hint: 'Look for the + and − signs that split the expression into parts.',
          };
        }
        const kindOf = r.int(0, 3);
        const [k, m] = [r.int(2, 9), r.int(2, 12)];
        const expr = [`${k}${v} + ${m}`, `${k}${v} − ${m}`, `${k}(${v} + ${m})`, `(${v} + ${m}) ÷ ${k}`][kindOf]!;
        const why = [
          `The last step is adding ${k}${v} and ${m}, so it is a sum of two terms.`,
          `The last step is subtracting ${m} from ${k}${v}, so it is a difference of two terms.`,
          `It is ${k} times (${v} + ${m}): a product of two factors, ${k} and the sum (${v} + ${m}).`,
          `It is (${v} + ${m}) divided by ${k}: a quotient of two expressions, the sum (${v} + ${m}) and ${k}.`,
        ][kindOf]!;
        return {
          type: 'multiple_choice',
          prompt: `Which words describe the expression ${expr}?`,
          correct: DESCRIBE[kindOf]!,
          wrong: DESCRIBE.filter((_, i) => i !== kindOf) as [string, string, string],
          explanation: why,
          hint: 'Which operation would you do last to find its value?',
        };
      }
    },
  },
  {
    ...variables,
    standards: [EE2],
    id: 'math-6-variable-expressions.evaluate',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['expressions', 'evaluate', 'order-of-operations'],
    generate(r): FamilyItem {
      for (;;) {
        const v = r.pick(LETTERS);
        const kind = r.int(0, 6);
        const [a, b, n] = [r.int(2, 5), r.int(1, 20), r.int(2, 9)];
        if (kind === 0) {
          if (n > 6) continue;
          const answer = a * n * n + b;
          return {
            type: 'fill_blank',
            prompt: `What is the value of ${a}${v}${SQUARED} + ${b} when ${v} = ${n}?`,
            answer,
            explanation: `Put ${n} in for ${v}: ${a} × ${n}${SQUARED} + ${b}. Square first, ${n}${SQUARED} = ${n * n}, then multiply and add: ${a} × ${n * n} + ${b} = ${a * n * n} + ${b} = ${answer}.`,
            hint: `The exponent goes with ${v} only, not with ${a}${v}.`,
          };
        }
        if (kind === 1) {
          if (n <= b || b > 9) continue;
          const answer = a * (n - b);
          return {
            type: 'fill_blank',
            prompt: `What is the value of ${a}(${v} − ${b}) when ${v} = ${n}?`,
            answer,
            explanation: `Put ${n} in for ${v}: ${a}(${n} − ${b}). Work inside the parentheses first: ${n} − ${b} = ${n - b}, and ${a} × ${n - b} = ${answer}.`,
            hint: 'Work inside the parentheses first.',
          };
        }
        if (kind === 2) {
          if ((n + b) % a !== 0) continue;
          const answer = (n + b) / a;
          return {
            type: 'fill_blank',
            prompt: `What is the value of (${v} + ${b}) ÷ ${a} when ${v} = ${n}?`,
            answer,
            explanation: `Put ${n} in for ${v}: (${n} + ${b}) ÷ ${a} = ${n + b} ÷ ${a} = ${answer}.`,
            hint: 'Work inside the parentheses first.',
          };
        }
        if (kind === 3) {
          const [w] = LETTERS.filter((x) => x !== v);
          const m = r.int(2, 9);
          const answer = a * n + b * m;
          if (b > 9) continue;
          return {
            type: 'fill_blank',
            prompt: `What is the value of ${a}${v} + ${b}${w} when ${v} = ${n} and ${w} = ${m}?`,
            answer,
            explanation: `${a}${v} means ${a} × ${v}, and ${b}${w} means ${b} × ${w}. So ${a} × ${n} + ${b} × ${m} = ${a * n} + ${b * m} = ${answer}.`,
            hint: 'A number next to a letter means multiply.',
          };
        }
        const s = r.int(2, 6);
        if (kind === 4) {
          return {
            type: 'fill_blank',
            prompt: `The formula V = s${CUBED} gives the volume of a cube with edges of length s. What is V when s = ${s}?`,
            answer: s ** 3,
            explanation: `s${CUBED} means s × s × s, so V = ${s} × ${s} × ${s} = ${s ** 3}.`,
            hint: `s${CUBED} means s × s × s, not s × 3.`,
          };
        }
        if (kind === 5) {
          return {
            type: 'fill_blank',
            prompt: `The formula A = 6s${SQUARED} gives the surface area of a cube with edges of length s. What is A when s = ${s}?`,
            answer: 6 * s * s,
            explanation: `Square first: ${s}${SQUARED} = ${s * s}. Then A = 6 × ${s * s} = ${6 * s * s}.`,
            hint: 'Square s before you multiply by 6.',
          };
        }
        const [l, wd] = [r.int(3, 20), r.int(2, 15)];
        if (l <= wd) continue;
        return {
          type: 'fill_blank',
          prompt: `The formula P = 2l + 2w gives the perimeter of a rectangle. What is P when l = ${l} and w = ${wd}?`,
          answer: 2 * l + 2 * wd,
          explanation: `P = 2 × ${l} + 2 × ${wd} = ${2 * l} + ${2 * wd} = ${2 * l + 2 * wd}.`,
          hint: '2l means 2 × l, and 2w means 2 × w.',
        };
      }
    },
  },
  {
    ...variables,
    standards: [EE6],
    id: 'math-6-variable-expressions.real-world',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['expressions', 'variables', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const story = r.pick(STORIES);
        const [k, m] = [r.int(2, 9), r.int(2, 20)];
        if (k === m) continue;
        const wrong = story.wrong(k, m);
        if (!distinctTexts([story.right(k, m), ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: story.text(r.pick(NAMES), k, m),
          correct: story.right(k, m),
          wrong: wrong as [string, string, string],
          explanation: story.why(k, m),
          hint: `What happens to ${story.v} first? What happens next?`,
        };
      }
    },
  },
  {
    ...equivalent,
    standards: [EE3],
    id: 'math-6-equivalent-expressions.distribute',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['expressions', 'distributive-property'],
    generate(r): FamilyItem {
      for (;;) {
        const v = r.pick(LETTERS);
        const [k, a, b] = [r.int(2, 9), r.int(1, 6), r.int(1, 12)];
        const minus = r.int(0, 2) === 0;
        const op = minus ? '−' : '+';
        const right = `${term(k * a, v)} ${op} ${k * b}`;
        // Multiplying only the first term, adding instead of multiplying, and joining unlike terms.
        const joined = minus ? k * a - k * b : k * a + k * b;
        const wrong = [`${term(k * a, v)} ${op} ${b}`, `${term(k + a, v)} ${op} ${k + b}`, joined > 0 ? term(joined, v) : `${term(k * a, v)} + ${k * b}`];
        if (!distinctTexts([right, ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: `Which expression equals ${k}(${term(a, v)} ${op} ${b}) and has no parentheses?`,
          correct: right,
          wrong: wrong as [string, string, string],
          explanation: `Multiply each term inside the parentheses by ${k}: ${k} × ${term(a, v)} = ${term(k * a, v)} and ${k} × ${b} = ${k * b}. So ${k}(${term(a, v)} ${op} ${b}) = ${right}.`,
          hint: `Multiply both terms inside the parentheses by ${k}.`,
        };
      }
    },
  },
  {
    ...equivalent,
    standards: [EE3],
    id: 'math-6-equivalent-expressions.factor',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['expressions', 'distributive-property', 'greatest-common-factor'],
    generate(r): FamilyItem {
      for (;;) {
        const [v, w] = two(r);
        const g = r.int(2, 9);
        const [a, b] = [r.int(1, 9), r.int(1, 9)];
        if (a === b || gcd(a, b) !== 1) continue;
        const second = r.int(0, 1) === 0 ? (n: number) => term(n, w) : (n: number) => String(n);
        const expr = `${term(g * a, v)} + ${second(g * b)}`;
        const right = `${g}(${term(a, v)} + ${second(b)})`;
        const smaller = Array.from({ length: g - 2 }, (_, i) => i + 2).filter((h) => g % h === 0);
        const h = smaller.length ? r.pick(smaller) : 0;
        // A common factor that isn't the greatest, dividing only one term, and adding the factor on.
        const pool = [
          ...(h ? [`${h}(${term((g * a) / h, v)} + ${second((g * b) / h)})`] : []),
          `${g}(${term(a, v)} + ${second(g * b)})`,
          `${g}(${term(g * a, v)} + ${second(b)})`,
          `${g} + (${term(a, v)} + ${second(b)})`,
        ];
        const wrong = r.shuffle(pool).slice(0, 3);
        if (!distinctTexts([right, ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: `Factor out the greatest common factor of ${expr}. Which expression do you get?`,
          correct: right,
          wrong: wrong as [string, string, string],
          explanation: `The greatest common factor of ${g * a} and ${g * b} is ${g}. ${term(g * a, v)} = ${g} × ${term(a, v)} and ${second(g * b)} = ${g} × ${second(b)}, so ${expr} = ${right}. Check by multiplying: ${g} × ${term(a, v)} + ${g} × ${second(b)} = ${expr}.`,
          hint: `What is the greatest number that divides both ${g * a} and ${g * b}?`,
        };
      }
    },
  },
  {
    ...equivalent,
    standards: [EE3],
    id: 'math-6-equivalent-expressions.like-terms',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['expressions', 'like-terms'],
    generate(r): FamilyItem {
      for (;;) {
        const [v, w] = two(r);
        const kind = r.int(0, 2);
        let expr: string;
        let right: string;
        let wrong: string[];
        let why: string;
        if (kind === 0) {
          const n = r.int(3, 5);
          expr = Array.from({ length: n }, () => v).join(' + ');
          right = `${n}${v}`;
          // Repeated multiplication instead of addition, adding the count on, and dropping the variable.
          wrong = [`${v}${n === 3 ? CUBED : n === 4 ? '⁴' : '⁵'}`, `${v} + ${n}`, String(n)];
          why = `Adding ${v} ${n} times is ${n} × ${v}, which is ${n}${v}.`;
        } else if (kind === 1) {
          const [a, b, c] = [r.int(1, 9), r.int(2, 15), r.int(1, 9)];
          if (a * c === a + c) continue;
          expr = `${term(a, v)} + ${b} + ${term(c, v)}`;
          right = `${term(a + c, v)} + ${b}`;
          // Adding the constant into the variable terms, multiplying the coefficients, and adding everything into a number.
          wrong = [term(a + b + c, v), `${term(a * c, v)} + ${b}`, String(a + b + c)];
          why = `${term(a, v)} and ${term(c, v)} are like terms: ${term(a, v)} + ${term(c, v)} = ${term(a + c, v)}. ${b} has no ${v}, so it stays on its own: ${right}.`;
        } else {
          const [a, b, c, d] = [r.int(1, 9), r.int(1, 9), r.int(1, 9), r.int(1, 9)];
          expr = `${term(a, v)} + ${term(b, w)} + ${term(c, v)} + ${term(d, w)}`;
          right = `${term(a + c, v)} + ${term(b + d, w)}`;
          // Adding every coefficient into one term, and pairing the terms by position instead of by letter.
          wrong = [`${a + b + c + d}${v}${w}`, term(a + b + c + d, v), `${term(a + b, v)} + ${term(c + d, w)}`];
          why = `Add the ${v} terms together and the ${w} terms together: ${term(a, v)} + ${term(c, v)} = ${term(a + c, v)}, and ${term(b, w)} + ${term(d, w)} = ${term(b + d, w)}. So the answer is ${right}.`;
        }
        if (!distinctTexts([right, ...wrong])) continue;
        return {
          type: 'multiple_choice',
          prompt: `Combine like terms. Which expression is equivalent to ${expr}?`,
          correct: right,
          wrong: wrong as [string, string, string],
          explanation: why,
          hint: 'Like terms have the same variable part. Add their coefficients.',
        };
      }
    },
  },
  {
    ...equivalent,
    standards: [EE4],
    id: 'math-6-equivalent-expressions.which-equivalent',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['expressions', 'equivalent-expressions'],
    generate(r): FamilyItem {
      for (;;) {
        const v = r.pick(LETTERS);
        let expr: string;
        let same: string[];
        let other: string[];
        if (r.int(0, 1) === 0) {
          const [k, b] = [r.int(2, 4), r.int(1, 9)];
          // k + b = kb only for 2 and 2, which would make "2v + 4" equivalent.
          if (k === 2 && b === 2) continue;
          expr = `${k}(${v} + ${b})`;
          same = [`${k}${v} + ${k * b}`, `${k * b} + ${k}${v}`, `${Array.from({ length: k }, () => v).join(' + ')} + ${k * b}`, `${k}(${b} + ${v})`];
          other = [`${k}${v} + ${b}`, `${k}${v} + ${k + b}`, `${v} + ${k * b}`, term(k + b, v), `${k}(${v} + ${k * b})`];
        } else {
          const [a, b] = [r.int(2, 9), r.int(2, 9)];
          if (a === b) continue;
          expr = `${a}${v} + ${b}${v}`;
          same = [`${a + b}${v}`, `${b}${v} + ${a}${v}`, `${v}(${a} + ${b})`];
          other = [`${a * b}${v}`, `${a + b}${v}${SQUARED}`, `${a + b} + ${v}`, `${a}${v} + ${b}`];
        }
        const rights = r.shuffle(same).slice(0, r.int(1, 3));
        const wrongs = r.shuffle(other.filter((t) => !rights.includes(t))).slice(0, 5 - rights.length);
        if (!distinctTexts([...rights, ...wrongs]) || rights.length + wrongs.length !== 5) continue;
        return {
          type: 'multi_select',
          prompt: `Which expressions are equivalent to ${expr}? Select all that apply.`,
          correct: rights,
          wrong: wrongs,
          explanation: `Equivalent expressions have the same value whatever number ${v} is. Try ${v} = 2 and ${v} = 5 in each one. ${rights.join(', ')} ${rights.length === 1 ? 'matches' : 'match'} ${expr} every time; the others give a different value for at least one of them.`,
          hint: `Pick a number for ${v} and work out each expression.`,
        };
      }
    },
  },
  {
    ...inequalities,
    id: 'math-6-inequalities.write',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['inequalities', 'word-problem'],
    generate(r): FamilyItem {
      const s = r.pick(CONSTRAINTS);
      const value = r.int(s.range[0], s.range[1]);
      const c = signed(value);
      const flip = s.dir === '>' ? '<' : '>';
      return {
        type: 'multiple_choice',
        prompt: s.text(c),
        correct: `${s.v} ${s.dir} ${c}`,
        // The sign the wrong way round, read right to left, and only the boundary.
        wrong: [`${s.v} ${flip} ${c}`, `${c} ${s.dir} ${s.v}`, `${s.v} = ${c}`],
        explanation: `The values that work are ${s.dir === '>' ? 'greater' : 'less'} than ${c}, so ${s.v} ${s.dir} ${c}. ${c} ${s.dir} ${s.v} says the opposite: that ${s.v} is ${s.dir === '>' ? 'less' : 'greater'} than ${c}. ${c} itself doesn't work, so ${s.v} = ${c} is wrong too.`,
        hint: 'Are the values that work greater than the number, or less than it?',
      };
    },
  },
  {
    ...inequalities,
    id: 'math-6-inequalities.solutions',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['inequalities', 'solutions'],
    generate(r): FamilyItem {
      for (;;) {
        const v = r.pick(LETTERS);
        const c = r.int(-5, 15);
        const dir = r.pick(['>', '<'] as const);
        const pool = [c, c - 1, c + 1, c - 0.5, c + 0.5, c - 3, c + 3, c + 7, c - 7];
        const picked = r.shuffle(pool).slice(0, 5);
        const holds = (x: number) => (dir === '>' ? x > c : x < c);
        const rights = picked.filter(holds);
        if (rights.length < 1 || rights.length > 4) continue;
        return {
          type: 'multi_select',
          prompt: `Which numbers are solutions of ${v} ${dir} ${signed(c)}? Select all that apply.`,
          correct: rights.map(half),
          wrong: picked.filter((x) => !holds(x)).map(half),
          explanation: `${v} ${dir} ${signed(c)} is true for every number ${dir === '>' ? 'greater' : 'less'} than ${signed(c)}, so it has infinitely many solutions, decimals included. ${signed(c)} itself is not one, because ${signed(c)} ${dir} ${signed(c)} is false. Here the solutions are ${[...rights].sort((x, y) => x - y).map(half).join(', ')}.`,
          hint: `Check each number: is it ${dir === '>' ? 'greater' : 'less'} than ${signed(c)}?`,
        };
      }
    },
  },
  {
    ...dependent,
    id: 'math-6-dependent-variables.which-variable',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['variables', 'dependent-variable'],
    generate(r): FamilyItem {
      const s = r.pick(RATES);
      const k = r.int(2, 60);
      const askDependent = r.int(0, 1) === 0;
      const [ind, dep] = [`${s.ind[0]}, ${s.ind[1]}`, `${s.dep[0]}, ${s.dep[1]}`];
      return {
        type: 'multiple_choice',
        prompt: `${s.text(k)} Which is the ${askDependent ? 'dependent' : 'independent'} variable?`,
        correct: askDependent ? dep : ind,
        wrong: [askDependent ? ind : dep, `${k}, ${s.rate}`, `both ${s.ind[0]} and ${s.dep[0]}`],
        explanation: `${s.dep[0]} depends on ${s.ind[0]}: ${s.dep[0]} = ${k}${s.ind[0]}. So ${s.dep[0]} is the dependent variable, and ${s.ind[0]}, which you choose, is the independent variable. ${k} is a fixed number, not a variable.`,
        hint: 'Which quantity do you get to choose? Which one is worked out from it?',
      };
    },
  },
  {
    ...dependent,
    id: 'math-6-dependent-variables.story-equation',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['variables', 'equations', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const k = r.int(2, 30);
        const times = r.int(0, 1) === 0;
        const rate = r.pick(RATES);
        const sum = r.pick(SUMS);
        const [text, x, y] = times ? [rate.text(k), rate.ind[0], rate.dep[0]] : [sum.text(k), sum.ind, sum.dep];
        const choices = ruleChoices({ times, k }, x, y, [1, times ? k : 1 + k]);
        if (!choices) continue;
        const [right, wrong] = choices;
        return {
          type: 'multiple_choice',
          prompt: `${text} Which equation shows ${y} in terms of ${x}?`,
          correct: right,
          wrong: r.shuffle(wrong).slice(0, 3) as [string, string, string],
          explanation: times
            ? `For every 1 that ${x} goes up, ${y} goes up by ${k}, and ${y} is 0 when ${x} is 0. So ${y} is ${k} times ${x}: ${right}. Check with ${x} = 2: ${y} = ${2 * k}.`
            : `${y} is always ${k} more than ${x}, so ${right}. Check with ${x} = 10: ${y} = ${10 + k}.`,
          hint: `Try a number for ${x}. What would ${y} be?`,
        };
      }
    },
  },
  {
    ...dependent,
    id: 'math-6-dependent-variables.table-equation',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['variables', 'equations', 'tables'],
    generate(r): FamilyItem {
      for (;;) {
        const [x, y] = r.pick([['x', 'y'], ['t', 'd'], ['n', 'c'], ['w', 's']] as const);
        const times = r.int(0, 1) === 0;
        const rule: Rule = { times, k: times ? r.int(2, 12) : r.int(2, 20) };
        const xs = fourFrom(r, 1, 12);
        const ys = xs.map((v) => apply(rule, v));
        const choices = ruleChoices(rule, x, y, [xs[0]!, ys[0]!]);
        if (!choices) continue;
        const [right, wrong] = choices;
        return {
          type: 'multiple_choice',
          prompt: `When ${x} is ${xs.slice(0, 3).join(', ')} and ${xs[3]}, ${y} is ${ys.slice(0, 3).join(', ')} and ${ys[3]}. Which equation fits every pair?`,
          correct: right,
          wrong: r.shuffle(wrong).slice(0, 3) as [string, string, string],
          explanation: rule.times
            ? `Each ${y} is ${rule.k} times its ${x}: ${xs.map((v, i) => `${rule.k} × ${v} = ${ys[i]}`).join(', ')}. So ${right}.`
            : `Each ${y} is ${rule.k} more than its ${x}: ${xs.map((v, i) => `${v} + ${rule.k} = ${ys[i]}`).join(', ')}. So ${right}.`,
          hint: `Compare each ${y} with its ${x}. Is it a number more, or a number of times as much?`,
        };
      }
    },
  },
  {
    ...dependent,
    id: 'math-6-dependent-variables.missing-value',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['variables', 'tables'],
    generate(r): FamilyItem {
      const times = r.int(0, 1) === 0;
      const rule: Rule = { times, k: times ? r.int(2, 12) : r.int(2, 30) };
      const xs = fourFrom(r, 1, 15);
      const ys = xs.map((v) => apply(rule, v));
      return {
        type: 'fill_blank',
        prompt: `The same rule turns each value of x into its value of y. When x is ${xs.slice(0, 3).join(', ')} and ${xs[3]}, y is ${ys.slice(0, 3).join(', ')} and what number?`,
        answer: ys[3]!,
        explanation: rule.times
          ? `Each y is ${rule.k} times its x: ${xs.slice(0, 3).map((v, i) => `${rule.k} × ${v} = ${ys[i]}`).join(', ')}. So y = ${rule.k}x, and when x is ${xs[3]}, y = ${rule.k} × ${xs[3]} = ${ys[3]}.`
          : `Each y is ${rule.k} more than its x: ${xs.slice(0, 3).map((v, i) => `${v} + ${rule.k} = ${ys[i]}`).join(', ')}. So y = x + ${rule.k}, and when x is ${xs[3]}, y = ${xs[3]} + ${rule.k} = ${ys[3]}.`,
        hint: 'Compare each y with its x. Is it a number more, or a number of times as much?',
      };
    },
  },
  {
    ...dependent,
    id: 'math-6-dependent-variables.graph-equation',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['variables', 'equations', 'coordinate-plane'],
    generate(r): FamilyItem {
      for (;;) {
        const times = r.int(0, 1) === 0;
        const rule: Rule = { times, k: times ? r.int(2, 5) : r.int(2, 6) };
        const xs = fourFrom(r, 0, times ? 10 : 10 - rule.k);
        const ys = xs.map((v) => apply(rule, v));
        const step = [1, 2, 5].find((s) => ys.every((v) => v % s === 0) && Math.max(...ys) <= 10 * s);
        if (!step) continue;
        const first = xs[0] === 0 ? 1 : 0;
        const choices = ruleChoices(rule, 'x', 'y', [xs[first]!, ys[first]!]);
        if (!choices) continue;
        const [right, wrong] = choices;
        const points = xs.map((v, i) => ({ x: v, y: ys[i]! }));
        const figure = gridFigure('A coordinate grid.', { top: 10, step: 1 }, { top: 10 * step, step }, points);
        return {
          type: 'multiple_choice',
          prompt: 'The points on the graph show how y depends on x. Which equation fits every point?',
          correct: right,
          wrong: r.shuffle(wrong).slice(0, 3) as [string, string, string],
          explanation: `The points are ${points.map((p) => `(${p.x}, ${p.y})`).join(', ')}. ${rule.times ? `Each y is ${rule.k} times its x` : `Each y is ${rule.k} more than its x`}, so ${right}.`,
          hint: 'Read each point as (x, y). How do you get y from x?',
          figure,
        };
      }
    },
  },
];
