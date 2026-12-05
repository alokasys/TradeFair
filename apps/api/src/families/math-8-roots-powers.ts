/**
 * Grade 8 irrational numbers, roots and scientific notation: rational
 * approximations (8.NS.A.2), square and cube roots (8.EE.A.2), estimating
 * with a single digit times a power of 10 (8.EE.A.3), and operations in
 * scientific notation (8.EE.A.4). Numbers in scientific notation are kept as
 * a whole-number mantissa and a power of 10, so every answer is exact.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { gcd, show } from './math-5-fractions.js';
import { withCommas } from './math-4-place-value.js';

const base = { version: 1, gradeLevel: '8', subject: 'math' as const, dok: 1 as const, difficultyTier: 'medium' as const };
const std = (code: string) => `CCSS.MATH.CONTENT.8.${code}`;
const estimates = { ...base, skillId: 'math-8-irrational-estimates', standards: [std('NS.A.2')], tags: ['irrational-numbers', 'estimation'] };
const roots = { ...base, skillId: 'math-8-roots', standards: [std('EE.A.2')], tags: ['square-roots', 'cube-roots'] };
const sciEstimates = { ...base, skillId: 'math-8-scientific-estimates', standards: [std('EE.A.3')], tags: ['scientific-notation', 'estimation'] };
const sciOps = { ...base, skillId: 'math-8-scientific-operations', standards: [std('EE.A.4')], tags: ['scientific-notation', 'operations'] };

/** Three different wrong strings, the likely mistakes first. */
function threeWrong(answer: string, candidates: string[]): [string, string, string] {
  const out = [...new Set(candidates)].filter((c) => c !== answer).slice(0, 3);
  if (out.length < 3) throw new Error(`only ${out.length} wrong choices for ${answer}`);
  return out as [string, string, string];
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => `${k < 0 ? '⁻' : ''}${[...String(Math.abs(k))].map((c) => SUP[Number(c)]).join('')}`;
const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));

/** m × 10^e, with m a whole number. */
type Sci = { m: number; e: number };
function norm({ m, e }: Sci): Sci {
  while (m % 10 === 0) [m, e] = [m / 10, e + 1];
  return { m, e };
}
/** "3.68 × 10⁵": the mantissa's digits with a point after the first. */
function sci(x: Sci): string {
  const { m, e } = norm(x);
  const s = String(m);
  return `${s[0]}${s.length > 1 ? `.${s.slice(1)}` : ''} × 10${sup(e + s.length - 1)}`;
}
/** The plain number: "42,000,000" or "0.00061". */
function plain(x: Sci): string {
  const { m, e } = norm(x);
  if (e >= 0) return withCommas(m * 10 ** e);
  const s = String(m).padStart(-e + 1, '0');
  return `${withCommas(Number(s.slice(0, e)))}.${s.slice(e)}`;
}
const times = (a: Sci, b: Sci): Sci => norm({ m: a.m * b.m, e: a.e + b.e });
const plus = (a: Sci, b: Sci): Sci => {
  const e = Math.min(a.e, b.e);
  return norm({ m: a.m * 10 ** (a.e - e) + b.m * 10 ** (b.e - e), e });
};
/** A coefficient from 1 to 9.9 in tenths, as a Sci with the given exponent. */
const coefficient = (tenths: number, exp: number): Sci => norm({ m: tenths, e: exp - 1 });
const exponentOf = (x: Sci) => norm(x).e + String(norm(x).m).length - 1;
const withExponent = (x: Sci, exp: number): Sci => ({ m: norm(x).m, e: exp - String(norm(x).m).length + 1 });

function nonSquare(r: Rng, lo: number, hi: number): number {
  for (;;) {
    const n = r.int(lo, hi);
    if (!isSquare(n)) return n;
  }
}
/** Tenths as "7.1". */
const tenthsOf = (t: number) => `${Math.floor(t / 10)}.${t % 10}`;
/** Hundredths as a decimal without trailing zeros: 5041 → "50.41", 4900 → "49". */
const hundredthsOf = (h: number) => (h % 100 === 0 ? String(h / 100) : `${Math.floor(h / 100)}.${String(h % 100).padStart(2, '0').replace(/0$/, '')}`);

export const gradeEightRootsPowersFamilies: ItemFamily[] = [
  {
    ...estimates,
    id: 'math-8-irrational-estimates.between-wholes',
    generate(r): FamilyItem {
      const n = nonSquare(r, 2, 200);
      const lo = Math.floor(Math.sqrt(n));
      const between = (a: number) => `Between ${a} and ${a + 1}`;
      return {
        type: 'multiple_choice',
        prompt: `Between which two whole numbers is √${n}?`,
        correct: between(lo),
        wrong: threeWrong(between(lo), [between(Math.floor(n / 2)), lo > 0 ? between(lo - 1) : between(lo + 2), between(lo + 1), between(lo + 2), between(lo + 3)]),
        explanation: `${lo}² = ${lo * lo} and ${lo + 1}² = ${(lo + 1) ** 2}. ${n} is between them, so √${n} is between ${lo} and ${lo + 1}.`,
        hint: `Which perfect squares are just below and just above ${n}?`,
      };
    },
  },
  {
    ...estimates,
    id: 'math-8-irrational-estimates.nearest-tenth',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const n = nonSquare(r, 2, 200);
        const x = Math.sqrt(n) * 10;
        // Never within 0.01 of halfway between two tenths, so the rounding isn't a close call.
        if (Math.abs(x - Math.floor(x) - 0.5) < 0.1) continue;
        const t = Math.round(x);
        const lo = Math.floor(x);
        const halfSquared = (2 * lo + 1) ** 2; // (lo + 0.5)² in 400ths of 1
        const half = `${Math.floor((2 * lo + 1) / 20)}.${String(((2 * lo + 1) * 5) % 100).padStart(2, '0')}`;
        const halfSq = `${Math.floor(halfSquared / 400)}.${String((halfSquared % 400) * 25).padStart(4, '0').replace(/0+$/, '')}`;
        return {
          type: 'multiple_choice',
          prompt: `To the nearest tenth, what is √${n}?`,
          correct: tenthsOf(t),
          wrong: threeWrong(tenthsOf(t), [t - 1, t + 1, t + 2, t - 2].filter((v) => v > 0).map(tenthsOf)),
          explanation: `${tenthsOf(lo)}² = ${hundredthsOf(lo * lo)} and ${tenthsOf(lo + 1)}² = ${hundredthsOf((lo + 1) ** 2)}, so √${n} is between ${tenthsOf(lo)} and ${tenthsOf(lo + 1)}. Halfway, ${half}² = ${halfSq}, which is ${halfSquared / 400 < n ? 'less' : 'more'} than ${n}, so √${n} is closer to ${tenthsOf(t)}.`,
          hint: `First find the two whole numbers √${n} is between. Then square some tenths between them.`,
        };
      }
    },
  },
  {
    ...estimates,
    id: 'math-8-irrational-estimates.compare',
    dok: 2,
    generate(r): FamilyItem {
      for (;;) {
        const k = r.int(3, 9);
        const n = nonSquare(r, k * k + 1, (k + 1) ** 2 - 1);
        const d = r.int(1, 9);
        const q = r.pick([3, 4, 6, 7, 8, 9]);
        const p = r.int(k * q + 1, (k + 1) * q - 1);
        if (gcd(p, q) !== 1) continue;
        const items = [
          { text: `√${n}`, value: Math.sqrt(n), about: true },
          { text: `${k}.${d}`, value: k + d / 10, about: false },
          { text: `${p}/${q}`, value: p / q, about: true },
          { text: k === 3 ? 'π' : `π + ${k - 3}`, value: Math.PI + k - 3, about: true },
        ];
        const most = r.int(0, 1) === 0;
        const sorted = [...items].sort((a, b) => (most ? b.value - a.value : a.value - b.value));
        if (Math.abs(sorted[0]!.value - sorted[1]!.value) < 0.04) continue;
        const shown = r.shuffle(items);
        return {
          type: 'multiple_choice',
          prompt: `Which number is the ${most ? 'greatest' : 'least'}: ${shown.map((i) => i.text).join(', ')}?`,
          correct: sorted[0]!.text,
          wrong: sorted.slice(1).map((i) => i.text) as [string, string, string],
          explanation: `Approximate each one: ${shown.map((i) => (i.about ? `${i.text} ≈ ${i.value.toFixed(2)}` : i.text)).join(', ')}. The ${most ? 'greatest' : 'least'} is ${sorted[0]!.text}.`,
          hint: 'Write each number as a decimal to two places, then compare.',
        };
      }
    },
  },
  {
    ...roots,
    id: 'math-8-roots.square-equation',
    generate(r): FamilyItem {
      const fraction = r.int(0, 2) === 0;
      const [a, b] = fraction ? (() => { for (;;) { const [x, y] = [r.int(1, 9), r.int(2, 12)]; if (gcd(x, y) === 1) return [x, y]; } })() : [r.int(2, 15), 1];
      const root = show([a, b]);
      const p = show([a * a, b * b]);
      const both = (v: string) => `x = ${v} or x = −${v}`;
      return {
        type: 'multiple_choice',
        prompt: `Solve x² = ${p}.`,
        correct: both(root),
        wrong: threeWrong(both(root), [`x = ${root}`, both(show([a * a, 2 * b * b])), both(show([a + b, b])), both(p)]),
        explanation: `${root} × ${root} = ${p}, and so does (−${root}) × (−${root}). So x = √${p.includes('/') ? `(${p})` : p} = ${root} or x = −√${p.includes('/') ? `(${p})` : p} = −${root}.`,
        hint: 'Which number times itself makes the right side? Is there a negative number that works too?',
      };
    },
  },
  {
    ...roots,
    id: 'math-8-roots.cube-equation',
    generate(r): FamilyItem {
      const kind = r.int(0, 2);
      // A whole number, a fraction, or a decimal in tenths, as the root.
      const [a, b] =
        kind === 0
          ? [r.int(2, 12), 1]
          : kind === 1
            ? (() => { for (;;) { const [x, y] = [r.int(1, 6), r.int(2, 7)]; if (gcd(x, y) === 1) return [x, y]; } })()
            : (() => { for (;;) { const x = r.int(1, 15); if (x % 10 !== 0) return [x, 10]; } })();
      const decimal = b === 10;
      // Decimals only over powers of 10, so they always end.
      const say = (n: number, d: number) => (decimal ? plain({ m: n, e: -Math.round(Math.log10(d)) }) : d === 1 ? withCommas(n) : show([n, d]));
      const root = say(a, b);
      const p = say(a ** 3, b ** 3);
      const under = p.includes('/') ? `(${p})` : p;
      // A cube's edge from its volume, or the bare equation.
      const cube = r.int(0, 1) === 0;
      const answer = cube ? `${root} cm` : `x = ${root}`;
      const as = (v: string) => (cube ? `${v} cm` : `x = ${v}`);
      // Dividing by 3 (or 6, a cube's faces) instead of taking the root, and for decimals the point moved or the root squared.
      const mistakes = decimal ? [say(a * a, 100), say(a, 100), say(2 * a, b), say(a + b, b)] : [say(a ** 3, 3 * b ** 3), say(a + b, b), say(a ** 3, 2 * b ** 3), say(2 * a, b)];
      return {
        type: 'multiple_choice',
        prompt: cube ? `A cube has a volume of ${p} cubic centimeters. How long is each edge?` : `Solve x³ = ${p}.`,
        correct: answer,
        wrong: threeWrong(answer, [cube ? as(decimal ? say(a * a, 100) : say(a ** 3, 6 * b ** 3)) : `x = ${root} or x = −${root}`, ...mistakes.map(as)]),
        explanation: cube
          ? `The volume is the edge length cubed, so the edge is ∛${under}. ${root} × ${root} × ${root} = ${p}, so each edge is ${root} cm.`
          : `${root} × ${root} × ${root} = ${p}, so x = ∛${under} = ${root}. A negative number cubed is negative, so −${root} doesn't work.`,
        hint: 'Which number times itself three times makes the right side?',
      };
    },
  },
  {
    ...roots,
    id: 'math-8-roots.evaluate',
    generate(r): FamilyItem {
      const s = r.int(2, 15);
      const t = r.int(2, 6);
      const add = r.int(0, 1) === 0 || s <= t;
      const value = add ? s + t : s - t;
      const op = add ? '+' : '−';
      // Halving the square, or dividing the cube by 3, instead of taking the root.
      const halved = add ? s * s + 2 * t : s * s - 2 * t;
      const thirded = add ? 3 * s + t ** 3 : 3 * s - t ** 3;
      return {
        type: 'multiple_choice',
        prompt: `What is √${s * s} ${op} ∛${t ** 3}?`,
        correct: String(value),
        wrong: threeWrong(String(value), [...(halved > 0 ? [show([halved, 2])] : []), ...(thirded > 0 ? [show([thirded, 3])] : []), String(s * t), String(value + 1), String(value + 2)]),
        explanation: `√${s * s} = ${s} because ${s}² = ${s * s}, and ∛${t ** 3} = ${t} because ${t}³ = ${t ** 3}. So ${s} ${op} ${t} = ${value}.`,
        hint: 'Find each root on its own first: which number squared, and which number cubed?',
      };
    },
  },
  {
    ...roots,
    id: 'math-8-roots.irrational',
    dok: 2,
    generate(r): FamilyItem {
      const n = nonSquare(r, 2, 99);
      const s = r.int(2, 12);
      const t = r.int(2, 5);
      const [p, q] = (() => { for (;;) { const [x, y] = [r.int(1, 20), r.pick([3, 4, 7, 8, 9, 11])]; if (gcd(x, y) === 1) return [x, y]; } })();
      return {
        type: 'multiple_choice',
        prompt: 'Which number is irrational?',
        correct: `√${n}`,
        wrong: [`√${s * s}`, `∛${t ** 3}`, `${p}/${q}`],
        explanation: `√${s * s} = ${s} and ∛${t ** 3} = ${t} are whole numbers, and ${p}/${q} is a fraction, so all three are rational. ${n} isn't a perfect square, so √${n} can't be written as a fraction: it is irrational, like √2.`,
        hint: 'A root of a perfect square or a perfect cube is a whole number. Which root is not?',
      };
    },
  },
  {
    ...sciEstimates,
    id: 'math-8-scientific-estimates.single-digit',
    generate(r): FamilyItem {
      for (;;) {
        const d = r.int(1, 9);
        const next = r.int(0, 9);
        if (next === 5 || (d === 9 && next >= 5)) continue;
        const small = r.int(0, 2) === 0;
        const exp = small ? -r.int(3, 7) : r.int(5, 10);
        const digits = Number(`${d}${next}${r.int(0, 9)}`);
        const exact: Sci = { m: digits, e: exp - 2 };
        const rounded = d + (next > 5 ? 1 : 0);
        const answer: Sci = { m: rounded, e: exp };
        const wrong = [withExponent(answer, exp + 1), withExponent(answer, exp - 1), { m: next > 5 ? d : d + 1, e: exp }, withExponent(answer, -exp)];
        return {
          type: 'multiple_choice',
          prompt: `Which is the best estimate of ${plain(exact)} as a single digit times a power of 10?`,
          correct: sci(answer),
          wrong: threeWrong(sci(answer), wrong.filter((w) => w.m > 0 && w.m < 10).map(sci)),
          explanation: `${plain(exact)} rounds to ${plain(answer)}, which is ${sci(answer).replace(' × ', ' times ')}: ${small ? `the first digit that isn't 0 is in the place for 10${sup(exp)}` : `the first digit is in the place for 10${sup(exp)}`}.`,
          hint: 'Round to the first digit. Then count how many places that digit is from the ones place.',
        };
      }
    },
  },
  {
    ...sciEstimates,
    id: 'math-8-scientific-estimates.how-many-times',
    dok: 2,
    generate(r): FamilyItem {
      // Sizes that are about right: a city of millions, the world near 10⁹, sand near 10⁻⁴ m, a virus near 10⁻⁷ m.
      const STORIES = [
        { small: false, m: [6, 7], gap: [1, 3], text: (a: string, b: string) => `A city has about ${a} people, and a town has about ${b} people. About how many times as many people live in the city?` },
        { small: false, m: [9, 9], gap: [1, 3], text: (a: string, b: string) => `The world has about ${a} people, and one country has about ${b} people. About how many times as many people does the world have?` },
        { small: true, m: [-4, -3], gap: [2, 3], text: (a: string, b: string) => `A grain of sand is about ${a} meters wide, and a bacterium is about ${b} meters wide. About how many times as wide is the grain of sand?` },
        { small: true, m: [-4, -4], gap: [2, 3], text: (a: string, b: string) => `A hair is about ${a} meters thick, and a virus is about ${b} meters wide. About how many times as thick is the hair?` },
      ];
      for (;;) {
        const story = r.pick(STORIES);
        const b = r.int(1, 4);
        const a = b * r.int(1, Math.floor(9 / b));
        const gap = r.int(story.gap[0]!, story.gap[1]!);
        const m = r.int(story.m[0]!, story.m[1]!);
        const n = m - gap;
        const ratio: Sci = norm({ m: a / b, e: gap });
        if (a / b === 1 && gap === 1) continue;
        const choice = (x: Sci) => plain(x);
        const correct = choice(ratio);
        return {
          type: 'multiple_choice',
          prompt: story.text(`${a} × 10${sup(m)}`, `${b} × 10${sup(n)}`),
          correct,
          wrong: threeWrong(correct, [choice({ m: ratio.m, e: ratio.e + 1 }), choice({ m: ratio.m, e: ratio.e - 1 }), choice({ m: ratio.m, e: ratio.e + 2 }), choice({ m: a - b || 1, e: gap })]),
          explanation: `Divide: ${a} ÷ ${b} = ${a / b}, and 10${sup(m)} ÷ 10${sup(n)} = 10${sup(gap)}. So it is about ${a / b} × 10${sup(gap)} = ${correct} times as ${story.small ? 'wide' : 'many'}.`,
          hint: 'Divide the single digits, then divide the powers of 10 by subtracting their exponents.',
        };
      }
    },
  },
  {
    ...sciOps,
    id: 'math-8-scientific-operations.multiply',
    generate(r): FamilyItem {
      const a = coefficient(r.int(10, 95), r.int(2, 9));
      const b = coefficient(r.pick([10, 15, 20, 25, 30, 40, 50]), r.int(2, 9));
      const product = times(a, b);
      const ea = exponentOf(a);
      const eb = exponentOf(b);
      const sum = plus(withExponent(a, 0), withExponent(b, 0));
      return {
        type: 'multiple_choice',
        prompt: `(${sci(a)}) × (${sci(b)}) = ? Give the answer in scientific notation.`,
        correct: sci(product),
        wrong: threeWrong(sci(product), [sci(withExponent(product, ea * eb)), sci(withExponent(sum, ea + eb)), sci(withExponent(product, exponentOf(product) + 1)), sci(withExponent(product, exponentOf(product) - 1)), sci(withExponent(product, exponentOf(product) + 2))]),
        explanation: `Multiply the coefficients and add the exponents: ${sci(withExponent(a, 0)).split(' ')[0]} × ${sci(withExponent(b, 0)).split(' ')[0]} = ${plain(times(withExponent(a, 0), withExponent(b, 0)))}, and 10${sup(ea)} × 10${sup(eb)} = 10${sup(ea + eb)}. In scientific notation that is ${sci(product)}.`,
        hint: 'Multiply the two numbers in front, and add the two exponents. Is the number in front still between 1 and 10?',
      };
    },
  },
  {
    ...sciOps,
    id: 'math-8-scientific-operations.divide',
    generate(r): FamilyItem {
      const quotient = coefficient(r.int(10, 95), r.int(1, 6));
      const b = coefficient(r.pick([10, 20, 25, 30, 40, 50, 60, 80]), r.int(2, 7));
      const a = times(quotient, b);
      if (String(norm(a).m).length > 3) return this.generate(r);
      const [ea, eb] = [exponentOf(a), exponentOf(b)];
      return {
        type: 'multiple_choice',
        prompt: `(${sci(a)}) ÷ (${sci(b)}) = ? Give the answer in scientific notation.`,
        correct: sci(quotient),
        wrong: threeWrong(sci(quotient), [sci(withExponent(quotient, ea + eb)), sci(withExponent(quotient, exponentOf(quotient) + 1)), sci(withExponent(quotient, exponentOf(quotient) - 1)), sci(withExponent(quotient, ea * eb))]),
        explanation: `Divide the coefficients and subtract the exponents: ${sci(withExponent(a, 0)).split(' ')[0]} ÷ ${sci(withExponent(b, 0)).split(' ')[0]} = ${plain(withExponent(quotient, exponentOf(quotient) - ea + eb))}, and 10${sup(ea)} ÷ 10${sup(eb)} = 10${sup(ea - eb)}. In scientific notation that is ${sci(quotient)}.`,
        hint: 'Divide the two numbers in front, and subtract the exponents. Is the number in front still between 1 and 10?',
      };
    },
  },
  {
    ...sciOps,
    id: 'math-8-scientific-operations.add',
    dok: 2,
    generate(r): FamilyItem {
      const ea = r.int(3, 8);
      const a = coefficient(r.int(11, 89), ea);
      const b = coefficient(r.int(11, 89), ea - r.int(1, 2));
      const sum = plus(a, b);
      const eb = exponentOf(b);
      const coefSum = plus(withExponent(a, 0), withExponent(b, 0));
      return {
        type: 'multiple_choice',
        prompt: `(${sci(a)}) + (${sci(b)}) = ? Give the answer in scientific notation.`,
        correct: sci(sum),
        wrong: threeWrong(sci(sum), [sci(withExponent(coefSum, ea)), sci(withExponent(coefSum, ea + eb)), sci(withExponent(sum, exponentOf(sum) - 1)), sci(withExponent(sum, exponentOf(sum) + 1))]),
        explanation: `Write both with the same power of 10 before adding: ${sci(b)} = ${plain(withExponent(b, eb - ea))} × 10${sup(ea)}. Then ${sci(withExponent(a, 0)).split(' ')[0]} + ${plain(withExponent(b, eb - ea))} = ${plain(withExponent(sum, exponentOf(sum) - ea))}, so the sum is ${sci(sum)}.`,
        hint: 'You can only add the numbers in front when the powers of 10 are the same. Rewrite one of them first.',
      };
    },
  },
  {
    ...sciOps,
    id: 'math-8-scientific-operations.units',
    dok: 2,
    generate(r): FamilyItem {
      const STORIES = [
        { from: 'meters', to: 'millimeters', shift: 3, text: (v: string, u: string) => `The seafloor spreads about ${v} meters a year. How many ${u} a year is that?`, e: [-2, -2] },
        { from: 'meters', to: 'millimeters', shift: 3, text: (v: string, u: string) => `A fingernail grows about ${v} meters a day. How many ${u} a day is that?`, e: [-5, -4] },
        { from: 'kilometers', to: 'meters', shift: 3, text: (v: string, u: string) => `A road is about ${v} kilometers long. How many ${u} long is that?`, e: [1, 3] },
      ];
      const story = r.pick(STORIES);
      const v = coefficient(r.int(11, 95), r.int(story.e[0]!, story.e[1]!));
      const converted = withExponent(v, exponentOf(v) + story.shift);
      return {
        type: 'multiple_choice',
        prompt: story.text(sci(v), story.to),
        correct: plain(converted),
        wrong: threeWrong(plain(converted), [plain(withExponent(v, exponentOf(v) - story.shift)), plain(withExponent(converted, exponentOf(converted) + 1)), plain(withExponent(converted, exponentOf(converted) - 1)), plain(v)]),
        explanation: `There are 1,000 ${story.to} in one ${story.from.replace(/s$/, '')}, so multiply by 10³: ${sci(v)} × 10³ = ${sci(converted)} = ${plain(converted)} ${story.to}.`,
        hint: `How many ${story.to} are in one ${story.from.replace(/s$/, '')}? Should the number get bigger or smaller?`,
      };
    },
  },
  {
    ...sciOps,
    id: 'math-8-scientific-operations.calculator',
    generate(r): FamilyItem {
      const exp = r.int(0, 2) === 0 ? -r.int(2, 6) : r.int(4, 9);
      const v = coefficient(r.int(11, 99), exp);
      const shown = `${sci(v).split(' ')[0]}E${exp < 0 ? '−' : ''}${Math.abs(exp)}`;
      return {
        type: 'multiple_choice',
        prompt: `A calculator shows ${shown}. What number is that?`,
        correct: plain(v),
        wrong: threeWrong(plain(v), [plain(withExponent(v, exp - 1)), plain(withExponent(v, exp + 1)), plain(withExponent(v, -exp)), plain(withExponent(v, exp + 2))]),
        explanation: `${shown} means ${sci(v)}. Moving the decimal point ${Math.abs(exp)} place${Math.abs(exp) === 1 ? '' : 's'} to the ${exp < 0 ? 'left' : 'right'} gives ${plain(v)}.`,
        hint: 'The number after E is the power of 10. Is it positive or negative?',
      };
    },
  },
];
