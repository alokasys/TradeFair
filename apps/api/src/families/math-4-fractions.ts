/**
 * Grade 4 fractions: comparing fractions with different numerators and
 * denominators (CCSS 4.NF.A.2) and tenths as hundredths (4.NF.C.5), built to
 * the item specs in content/specs/math/4/NF.md. Wrong options come from the
 * misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const NF2 = 'CCSS.MATH.CONTENT.4.NF.A.2';
const NF5 = 'CCSS.MATH.CONTENT.4.NF.C.5';

const compare = { version: 1, skillId: 'math-4-compare-fractions', subject: 'math' as const, gradeLevel: '4', standards: [NF2] };
const tenths = { version: 1, skillId: 'math-4-tenths-hundredths', subject: 'math' as const, gradeLevel: '4', standards: [NF5] };

// Grade 4's official denominators, less 100, which the tenths skill covers.
const DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12];
const NAMES = ['Ava', 'Ben', 'Kim', 'Leo', 'Maya', 'Omar', 'Rosa', 'Sam', 'Tia', 'Zane'];

type Frac = [number, number];
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
const show = ([a, b]: Frac) => `${a}/${b}`;
/** Negative, zero or positive as x is less than, equal to or more than y. */
const cmp = (x: Frac, y: Frac) => x[0] * y[1] - y[0] * x[1];

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** "3/4 = 6/8 and 5/8", leaving a fraction already over the common denominator as it is. */
const rewrite = (fracs: Frac[], common: number) =>
  list(fracs.map(([a, b]) => (b === common ? `${a}/${b}` : `${a}/${b} = ${(a * common) / b}/${common}`)));

/** A proper fraction with one of the grade's denominators. */
function proper(r: Rng, denominators = DENOMINATORS): Frac {
  const b = r.pick(denominators);
  return [r.int(1, b - 1), b];
}

/**
 * Two fractions with different numerators and different denominators whose
 * common denominator is at most 24, so it can be found by skip counting.
 * About one pair in five is equal (2/3 and 8/12), because = is one of the
 * symbols the standard asks for.
 */
function comparePair(r: Rng): [Frac, Frac] {
  for (;;) {
    const x = proper(r);
    let y: Frac;
    if (r.int(0, 4) === 0) {
      const k = r.int(2, 6);
      y = [x[0] * k, x[1] * k];
      if (!DENOMINATORS.includes(y[1])) continue;
    } else {
      y = proper(r);
    }
    if (x[0] === y[0] || x[1] === y[1] || lcm(x[1], y[1]) > 24) continue;
    return r.int(0, 1) === 0 ? [x, y] : [y, x];
  }
}

/** Why one fraction is greater, or why two are equal, over their common denominator. */
function compareReason(x: Frac, y: Frac) {
  const common = lcm(x[1], y[1]);
  const [cx, cy] = [(x[0] * common) / x[1], (y[0] * common) / y[1]];
  const over = `Write both with a denominator of ${common}: ${rewrite([x, y], common)}.`;
  if (cx === cy) return `${over} They are the same amount, so ${show(x)} = ${show(y)}.`;
  return `${over} ${cx}/${common} is ${cx > cy ? 'more' : 'less'} than ${cy}/${common}, so ${show(x)} ${cx > cy ? '>' : '<'} ${show(y)}.`;
}

/** Four proper fractions with different values, all with denominators that divide `common`, and at least three different denominators. */
function fourOver(r: Rng, common: number): Frac[] {
  const denominators = DENOMINATORS.filter((d) => common % d === 0);
  for (;;) {
    const fracs = Array.from({ length: 4 }, () => proper(r, denominators));
    const values = new Set(fracs.map(([a, b]) => (a * common) / b));
    if (values.size === 4 && new Set(fracs.map((f) => f[1])).size >= 3) return fracs;
  }
}

const FOODS = ['pizza', 'pie', 'cake', 'melon', 'pan of cornbread'];

/** a tenths and b hundredths whose sum is under one whole, with its tens digit spread evenly; b is never a whole number of tenths. */
function tenthsAndHundredths(r: Rng, maxTens = 9) {
  const tens = r.int(1, maxTens);
  const a = r.int(1, tens);
  return { a, b: 10 * (tens - a) + r.int(1, 9) };
}

export const fractionFamilies: ItemFamily[] = [
  {
    ...compare,
    id: 'math-4-compare-fractions.which-is-true',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['fractions', 'compare'],
    generate(r): FamilyItem {
      const [x, y] = comparePair(r);
      const c = cmp(x, y);
      const statements = ['>', '<', '='].map((s) => `${show(x)} ${s} ${show(y)}`);
      const correct = statements[c > 0 ? 0 : c < 0 ? 1 : 2]!;
      return {
        type: 'multiple_choice',
        prompt: `Compare ${show(x)} and ${show(y)}. Which is true?`,
        correct,
        wrong: [...statements.filter((s) => s !== correct), "You can't tell, because the denominators are different."] as [string, string, string],
        explanation: compareReason(x, y),
        hint: 'Write both fractions with the same denominator. Then compare the numerators.',
      };
    },
  },
  {
    ...compare,
    id: 'math-4-compare-fractions.benchmark',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'compare', 'benchmark'],
    generate(r): FamilyItem {
      const greater = r.int(0, 1) === 0;
      const side = ([a, b]: Frac) => Math.sign(2 * a - b);
      const want = greater ? 1 : -1;
      const pool = DENOMINATORS.filter((d) => d > 2);
      for (;;) {
        const right = proper(r, pool);
        if (side(right) !== want) continue;
        // One wrong choice is exactly 1/2 when there's an even denominator:
        // "greater than" and "less than" both leave it out.
        const others: Frac[] = [];
        if (r.int(0, 1) === 0) {
          const b = r.pick([4, 6, 8, 10, 12]);
          others.push([b / 2, b]);
        }
        while (others.length < 3) {
          const f = proper(r, pool);
          if (side(f) === -want) others.push(f);
        }
        const all = [right, ...others];
        const values = new Set(all.map(([a, b]) => a / b));
        // Picking the biggest numerator (for "greater") or the smallest (for
        // "less") must not work.
        const nums = all.map((f) => f[0]);
        const extreme = greater ? Math.max(...nums) : Math.min(...nums);
        if (values.size < 4 || right[0] === extreme || nums.filter((n) => n === extreme).length > 1) continue;
        const [a, b] = right;
        return {
          type: 'multiple_choice',
          prompt: `Which fraction is ${greater ? 'greater' : 'less'} than 1/2?`,
          correct: show(right),
          wrong: others.map(show) as [string, string, string],
          explanation: `A fraction is ${greater ? 'more' : 'less'} than 1/2 when its numerator is ${greater ? 'more' : 'less'} than half its denominator. For ${show(right)}, ${a} + ${a} = ${2 * a}, which is ${greater ? 'more' : 'less'} than ${b}. Each other choice is ${greater ? 'less than or equal to' : 'more than or equal to'} 1/2.`,
          hint: 'Double each numerator and compare it with the denominator.',
        };
      }
    },
  },
  {
    ...compare,
    id: 'math-4-compare-fractions.greatest',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['fractions', 'compare', 'order'],
    generate(r): FamilyItem {
      const greatest = r.int(0, 1) === 0;
      const common = r.pick([8, 10, 12, 24]);
      for (;;) {
        const fracs = fourOver(r, common);
        // Explained over the smallest common denominator, which may be less than `common`.
        const least = fracs.reduce((m, f) => lcm(m, f[1]), 1);
        const scaled = fracs.map(([a, b]) => (a * least) / b);
        const target = greatest ? Math.max(...scaled) : Math.min(...scaled);
        const right = fracs[scaled.indexOf(target)]!;
        // The biggest numerator (for "greatest") or the smallest (for
        // "least") must belong to a wrong choice.
        const nums = fracs.map((f) => f[0]);
        const extreme = greatest ? Math.max(...nums) : Math.min(...nums);
        if (right[0] === extreme) continue;
        return {
          type: 'multiple_choice',
          prompt: `Which fraction is the ${greatest ? 'greatest' : 'least'}?`,
          correct: show(right),
          wrong: fracs.filter((f) => f !== right).map(show) as [string, string, string],
          explanation: `Write them all with a denominator of ${least}: ${rewrite(fracs, least)}. ${target}/${least} is the ${greatest ? 'most' : 'least'}${right[1] === least ? '' : `, so ${show(right)} is the ${greatest ? 'greatest' : 'least'}`}.`,
          hint: 'Find one denominator that all four can be written with.',
        };
      }
    },
  },
  {
    ...compare,
    id: 'math-4-compare-fractions.same-whole',
    dok: 3,
    difficultyTier: 'hard',
    tags: ['fractions', 'compare', 'same-whole'],
    generate(r): FamilyItem {
      const [first, second] = r.shuffle(NAMES);
      const food = r.pick(FOODS);
      const [p, q] = r.shuffle(DENOMINATORS).slice(0, 2).sort((m, n) => m - n) as [number, number];
      const shared = r.int(0, 1) === 0;
      // In the two-whole story the bigger fraction is always of the smaller
      // whole, so it really can't be told who ate more.
      const prompt = shared
        ? `${first} and ${second} shared a ${food}. ${first} ate 1/${p} of it, and ${second} ate 1/${q} of it. Who ate more?`
        : `${first} ate 1/${p} of a small ${food}. ${second} ate 1/${q} of a large ${food}. Who ate more?`;
      const firstMore = `${first}, because 1/${p} is more than 1/${q}.`;
      const cantTell = `You can't tell: the ${food === 'pan of cornbread' ? 'pans' : `${food}s`} aren't the same size.`;
      const sharedCantTell = `You can't tell without knowing how big the ${food} is.`;
      const options = {
        firstMore,
        secondMore: `${second}, because ${q} is more than ${p}.`,
        same: 'They ate the same amount: one piece each.',
      };
      return {
        type: 'multiple_choice',
        prompt,
        correct: shared ? firstMore : cantTell,
        wrong: (shared ? [options.secondMore, options.same, sharedCantTell] : [options.firstMore, options.secondMore, options.same]) as [string, string, string],
        explanation: shared
          ? `They shared one ${food}, so both fractions are of the same whole. Cut into ${p} equal parts, each part is bigger than when it's cut into ${q}, so 1/${p} > 1/${q} and ${first} ate more.`
          : `1/${p} is more than 1/${q} only when both are parts of the same whole. A small ${food} and a large ${food} are different wholes, so you can't tell who ate more.`,
        hint: 'Are the two fractions parts of the same whole?',
      };
    },
  },
  {
    ...tenths,
    id: 'math-4-tenths-hundredths.equivalent',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['fractions', 'tenths', 'hundredths'],
    generate(r): FamilyItem {
      const a = r.int(1, 10);
      const toHundredths = r.int(0, 1) === 0;
      const prompt = toHundredths
        ? r.pick([`${a}/10 = ?/100`, `How many hundredths are in ${a}/10?`, `${a} tenths = ? hundredths`])
        : r.pick([`${10 * a}/100 = ?/10`, `How many tenths are in ${10 * a}/100?`, `${10 * a} hundredths = ? tenths`]);
      return {
        type: 'fill_blank',
        prompt,
        answer: toHundredths ? 10 * a : a,
        explanation: toHundredths
          ? `One tenth is 10 hundredths, so ${a}/10 = ${10 * a}/100. Multiply the numerator and the denominator by 10.`
          : `10 hundredths make one tenth, so ${10 * a}/100 = ${a}/10. Divide the numerator and the denominator by 10.`,
        hint: 'How many hundredths make one tenth?',
      };
    },
  },
  {
    ...tenths,
    id: 'math-4-tenths-hundredths.add',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['fractions', 'tenths', 'hundredths', 'addition'],
    generate(r): FamilyItem {
      const { a, b } = tenthsAndHundredths(r);
      const tenthsFirst = r.int(0, 1) === 0;
      const sum = tenthsFirst ? `${a}/10 + ${b}/100` : `${b}/100 + ${a}/10`;
      const terms = tenthsFirst ? `${10 * a}/100 + ${b}/100` : `${b}/100 + ${10 * a}/100`;
      return {
        type: 'fill_blank',
        prompt: `${sum} = ?/100`,
        answer: 10 * a + b,
        explanation: `${a}/10 = ${10 * a}/100, so ${sum} = ${terms} = ${10 * a + b}/100.`,
        hint: `Write ${a}/10 as hundredths first.`,
      };
    },
  },
  {
    ...tenths,
    id: 'math-4-tenths-hundredths.context',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'tenths', 'hundredths', 'word-problem'],
    generate(r): FamilyItem {
      const name = r.pick(NAMES);
      if (r.int(0, 1) === 0) {
        const t = r.int(1, 9);
        let p = r.int(1, 9);
        if (t === p) p = p === 9 ? 1 : p + 1;
        return {
          type: 'multiple_choice',
          prompt: `${name} has ${t} dimes and ${p} pennies. A dime is 1/10 of a dollar, and a penny is 1/100 of a dollar. What fraction of a dollar does ${name} have?`,
          correct: `${10 * t + p}/100`,
          wrong: r.shuffle([`${t + p}/100`, `${t + p}/110`, `${10 * p + t}/100`]) as [string, string, string],
          explanation: `${t} dimes are ${t}/10 = ${10 * t}/100 of a dollar, and ${p} pennies are ${p}/100. ${10 * t}/100 + ${p}/100 = ${10 * t + p}/100.`,
          hint: 'How many hundredths of a dollar is one dime?',
        };
      }
      const { a, b } = tenthsAndHundredths(r);
      const unit = ' of a meter';
      return {
        type: 'multiple_choice',
        prompt: `${name} has a ribbon ${a}/10 of a meter long and another ${b}/100 of a meter long. How long are the two ribbons together?`,
        correct: `${10 * a + b}/100${unit}`,
        wrong: r.shuffle([`${a + b}/100${unit}`, `${a + b}/110${unit}`, `${a + b}/10${unit}`]) as [string, string, string],
        explanation: `${a}/10 = ${10 * a}/100, so the ribbons are ${10 * a}/100 + ${b}/100 = ${10 * a + b}/100 of a meter.`,
        hint: `Write ${a}/10 of a meter as hundredths first.`,
      };
    },
  },
];
