/**
 * math-4-multistep-word-problems: CCSS 4.OA.A.3, built to the item spec in
 * content/specs/math/4/OA.md. Multistep stories with whole numbers and the
 * four operations, remainders that have to be interpreted, and equations
 * with a letter for the unknown. Wrong options come from the misconceptions
 * the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import { withCommas } from './math-4-place-value.js';
import type { Rng } from './rng.js';

const OA3 = 'CCSS.MATH.CONTENT.4.OA.A.3';

const common = {
  version: 1,
  skillId: 'math-4-multistep-word-problems',
  subject: 'math' as const,
  gradeLevel: '4',
  standards: [OA3],
};

const NAMES = ['Ava', 'Ben', 'Kim', 'Leo', 'Maya', 'Omar', 'Rosa', 'Sam', 'Tia', 'Zane'];

/** A whole number divided by a one-digit number, with a remainder that isn't the quotient or one more than it. */
function division(r: Rng) {
  for (;;) {
    const k = r.int(3, 9);
    const n = r.int(20, 200);
    const [q, rem] = [Math.floor(n / k), n % k];
    if (rem !== 0 && rem !== q && rem !== q + 1) return { n, k, q, rem };
  }
}

// Each remainder story: what it asks (the next whole group, the full groups,
// or what's left over), and its words.
const REMAINDER_STORIES: { asks: 'up' | 'down' | 'left'; text: (n: number, k: number, name: string) => string }[] = [
  { asks: 'up', text: (n, k) => `${n} students are going on a trip. Each van holds ${k} students. How many vans do they need?` },
  { asks: 'up', text: (n, k) => `A baker packs ${n} muffins into boxes of ${k}. How many boxes does the baker need to pack them all?` },
  { asks: 'up', text: (n, k, name) => `${name} needs ${n} cups for a party. Cups come in packs of ${k}. How many packs must ${name} buy?` },
  { asks: 'down', text: (n, k, name) => `${name} has ${n} stickers. Each page of an album holds ${k} stickers. How many pages can ${name} fill?` },
  { asks: 'down', text: (n, k) => `A farmer has ${n} eggs. Each carton holds ${k} eggs. How many cartons can the farmer fill?` },
  { asks: 'down', text: (n, k, name) => `${name} has ${n} beads. Each bracelet uses ${k} beads. How many bracelets can ${name} make?` },
  { asks: 'left', text: (n, k, name) => `${name} shares ${n} marbles equally among ${k} friends, giving each friend as many as possible. How many marbles are left over?` },
  { asks: 'left', text: (n, k) => `A coach has ${n} players and makes teams of ${k}, with as many full teams as possible. How many players are not on a team?` },
];

// The multistep stories. Each has its numbers, its value, the letter for its
// unknown, the right equation, and wrong equations from the misconceptions:
// the wrong operation for a step, a step left out, or adding what should be
// taken away. A wrong equation's value never matches the right one.
interface Story {
  prompt: string;
  question: string;
  unknown: string;
  what: string;
  value: number;
  equation: string;
  wrongEquations: string[];
  explanation: string;
  hint: string;
}

const STORIES: ((r: Rng, name: string) => Story)[] = [
  // Equal groups, then take some away.
  (r) => {
    const [a, b] = [r.int(3, 9), r.int(12, 250)];
    let c = r.int(Math.floor((a * b) / 4), a * b - 1);
    // Selling as many as one box holds would make "a × c − b" read the same as the right equation.
    if (c === b) c += 1;
    const value = a * b - c;
    return {
      prompt: `A store has ${a} boxes with ${b} pencils in each box. It sells ${withCommas(c)} pencils.`,
      question: 'How many pencils are left?',
      unknown: 'p',
      what: 'the number of pencils left',
      value,
      equation: `${a} × ${b} − ${withCommas(c)} = p`,
      wrongEquations: [`${a} + ${b} − ${withCommas(c)} = p`, `${a} × ${b} + ${withCommas(c)} = p`, `${a} × ${withCommas(c)} − ${b} = p`],
      explanation: `The store starts with ${a} × ${b} = ${withCommas(a * b)} pencils. After selling ${withCommas(c)}, ${withCommas(a * b)} − ${withCommas(c)} = ${withCommas(value)} pencils are left.`,
      hint: 'First find how many pencils the store has in all.',
    };
  },
  // Share into equal groups, then take some groups away.
  (r) => {
    const [k, m] = [r.int(3, 9), r.int(20, 150)];
    const s = r.int(2, m - 1);
    const n = k * m;
    return {
      prompt: `A farm packs ${withCommas(n)} apples into bags of ${k}. It sells ${s} of the bags.`,
      question: 'How many bags are left?',
      unknown: 'b',
      what: 'the number of bags left',
      value: m - s,
      equation: `${withCommas(n)} ÷ ${k} − ${s} = b`,
      wrongEquations: [`${withCommas(n)} − ${s} ÷ ${k} = b`, `${withCommas(n)} − ${k} − ${s} = b`, `${withCommas(n)} ÷ ${k} + ${s} = b`],
      explanation: `${withCommas(n)} ÷ ${k} = ${m} bags. After selling ${s}, ${m} − ${s} = ${m - s} bags are left.`,
      hint: 'First find how many bags the farm packs.',
    };
  },
  // A total cost, then the change.
  (r) => {
    const [p, t] = [r.int(4, 25), r.int(12, 35)];
    const cost = p * t;
    const paid = (Math.floor(cost / 100) + 1) * 100;
    return {
      prompt: `Tickets cost $${p} each. A class buys ${t} tickets and pays with $${withCommas(paid)}.`,
      question: 'How many dollars of change does the class get?',
      unknown: 'c',
      what: 'the change in dollars',
      value: paid - cost,
      equation: `${withCommas(paid)} − ${p} × ${t} = c`,
      wrongEquations: [`${withCommas(paid)} − ${p} − ${t} = c`, `${p} × ${t} + ${withCommas(paid)} = c`, `${withCommas(paid)} ÷ ${p} − ${t} = c`],
      explanation: `The tickets cost ${p} × ${t} = $${withCommas(cost)}. The change is ${withCommas(paid)} − ${withCommas(cost)} = $${withCommas(paid - cost)}.`,
      hint: 'First find what the tickets cost in all.',
    };
  },
  // Two sets of equal groups, added.
  (r) => {
    const [a, b, c] = [r.int(2, 9), r.int(12, 99), r.int(2, 9)];
    let d = r.int(12, 99);
    if (d === b) d = b === 99 ? 12 : b + 1;
    const value = a * b + c * d;
    return {
      prompt: `A library has ${a} shelves with ${b} books on each and ${c} shelves with ${d} books on each.`,
      question: 'How many books are on the shelves in all?',
      unknown: 'n',
      what: 'the number of books in all',
      value,
      equation: `${a} × ${b} + ${c} × ${d} = n`,
      wrongEquations: [`${a} + ${b} + ${c} + ${d} = n`, `(${a} + ${c}) × ${b} = n`, `${a} × ${b} × ${c} × ${d} = n`],
      explanation: `${a} × ${b} = ${withCommas(a * b)} books and ${c} × ${d} = ${withCommas(c * d)} books. ${withCommas(a * b)} + ${withCommas(c * d)} = ${withCommas(value)} books in all.`,
      hint: 'Find the books on each kind of shelf first.',
    };
  },
  // Some each day, then what's left of a total.
  (r, name) => {
    const [p, d] = [r.int(12, 45), r.int(4, 9)];
    const read = p * d;
    const total = read + r.int(15, 300);
    return {
      prompt: `${name}'s book has ${total} pages. ${name} reads ${p} pages a day for ${d} days.`,
      question: 'How many pages are left to read?',
      unknown: 'p',
      what: 'the number of pages left to read',
      value: total - read,
      equation: `${total} − ${p} × ${d} = p`,
      wrongEquations: [`${total} − ${p} − ${d} = p`, `${total} + ${p} × ${d} = p`, `(${total} − ${p}) × ${d} = p`],
      explanation: `${name} reads ${p} × ${d} = ${withCommas(read)} pages. ${withCommas(total)} − ${withCommas(read)} = ${withCommas(total - read)} pages are left.`,
      hint: 'First find how many pages get read in all.',
    };
  },
];

function story(r: Rng): Story {
  const name = r.pick(NAMES);
  return r.pick(STORIES)(r, name);
}

export const multistepFamilies: ItemFamily[] = [
  {
    ...common,
    id: 'math-4-multistep-word-problems.remainder',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['word-problem', 'division', 'remainder'],
    generate(r): FamilyItem {
      const { n, k, q, rem } = division(r);
      const s = r.pick(REMAINDER_STORIES);
      const prompt = s.text(n, k, r.pick(NAMES));
      const choices = { up: String(q + 1), down: String(q), left: String(rem), raw: `${q} R${rem}` };
      const why = {
        up: `${n} ÷ ${k} = ${q} R${rem}. ${q} full groups leave ${rem} more, which need one more group, so the answer is ${q + 1}.`,
        down: `${n} ÷ ${k} = ${q} R${rem}. Only ${q} groups can be full; the ${rem} left over aren't enough for another one, so the answer is ${q}.`,
        left: `${n} ÷ ${k} = ${q} R${rem}. After ${q} full groups of ${k}, ${rem} are left over.`,
      };
      return {
        type: 'multiple_choice',
        prompt,
        correct: choices[s.asks],
        wrong: (['up', 'down', 'left', 'raw'] as const).filter((c) => c !== s.asks).map((c) => choices[c]) as [string, string, string],
        explanation: why[s.asks],
        hint: `Divide ${n} by ${k}. Then think about what the remainder means here.`,
      };
    },
  },
  {
    ...common,
    id: 'math-4-multistep-word-problems.solve',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['word-problem', 'multistep'],
    generate(r): FamilyItem {
      const s = story(r);
      return {
        type: 'fill_blank',
        prompt: `${s.prompt} ${s.question}`,
        answer: s.value,
        explanation: s.explanation,
        hint: s.hint,
      };
    },
  },
  {
    ...common,
    id: 'math-4-multistep-word-problems.equation',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['word-problem', 'multistep', 'equation'],
    generate(r): FamilyItem {
      const s = story(r);
      return {
        type: 'multiple_choice',
        prompt: `${s.prompt} Which equation finds ${s.unknown}, ${s.what}?`,
        correct: s.equation,
        wrong: r.shuffle(s.wrongEquations) as [string, string, string],
        explanation: `${s.explanation} So the equation is ${s.equation}, and ${s.unknown} = ${withCommas(s.value)}.`,
        hint: s.hint,
      };
    },
  },
];
