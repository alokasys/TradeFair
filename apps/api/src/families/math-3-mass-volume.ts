/**
 * math-3-mass-liquid-volume: CCSS 3.MD.A.2, built to the item spec in
 * content/specs/math/3/MD.md. Estimates use everyday objects with typical
 * masses and capacities. A wrong option is the same number in the other mass
 * unit, a mass unit for a liquid, or an amount at least 10 times off, so no
 * wrong option is a fair estimate. Reading a scale or beaker waits for
 * visuals.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const A2 = 'CCSS.MATH.CONTENT.3.MD.A.2';

const common = {
  version: 1,
  skillId: 'math-3-mass-liquid-volume',
  subject: 'math' as const,
  gradeLevel: '3',
  standards: [A2],
};

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];

type Unit = 'g' | 'kg' | 'L';
interface Thing {
  name: string;
  value: number;
  unit: Unit;
}

// Typical masses and capacities, rounded to a friendly estimate. The paper
// clip and the 1-liter bottle are the hints' benchmarks, so they're not asked.
const MASSES: Thing[] = (
  [
  ['a grape', 5, 'g'],
  ['a pencil', 5, 'g'],
  ['a crayon', 5, 'g'],
  ['a coin', 5, 'g'],
  ['a strawberry', 10, 'g'],
  ['an eraser', 20, 'g'],
  ['a toothbrush', 20, 'g'],
  ['a slice of bread', 30, 'g'],
  ['a spoon', 30, 'g'],
  ['an egg', 50, 'g'],
  ['a tennis ball', 60, 'g'],
  ['a lemon', 100, 'g'],
  ['a banana', 100, 'g'],
  ['a bar of soap', 100, 'g'],
  ['a baseball', 150, 'g'],
  ['an apple', 200, 'g'],
  ['an orange', 200, 'g'],
  ['a potato', 200, 'g'],
  ['a cell phone', 200, 'g'],
  ['a cucumber', 300, 'g'],
  ['a soccer ball', 400, 'g'],
  ['a loaf of bread', 500, 'g'],
  ['a math textbook', 1, 'kg'],
  ['a laptop', 2, 'kg'],
  ['a newborn baby', 3, 'kg'],
  ['a brick', 3, 'kg'],
  ['a cat', 4, 'kg'],
  ['a watermelon', 5, 'kg'],
  ['a classroom chair', 5, 'kg'],
  ['a backpack of books', 5, 'kg'],
  ['a bowling ball', 6, 'kg'],
  ['a bicycle', 15, 'kg'],
  ['a microwave oven', 15, 'kg'],
  ['a fridge', 80, 'kg'],
  ['a motorcycle', 200, 'kg'],
  ['a piano', 250, 'kg'],
  ['a horse', 500, 'kg'],
  ] as [string, number, Unit][]
).map(([name, value, unit]) => ({ name, value, unit }));

const CAPACITIES: Thing[] = (
  [
  ['a kettle', 2],
  ['a large milk jug', 4],
  ['a watering can', 5],
  ['a cooking pot', 5],
  ['a bucket', 10],
  ['a water cooler jug', 20],
  ['a fish tank', 40],
  ["a car's gas tank", 50],
  ['a bathtub', 200],
  ['a rain barrel', 200],
  ['a kiddie pool', 400],
  ] as [string, number][]
).map(([name, value]) => ({ name, value, unit: 'L' }));

const ROUND_AMOUNTS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

const base = (t: { value: number; unit: Unit }) => (t.unit === 'kg' ? t.value * 1000 : t.value);
const unitWord = (value: number, unit: Unit) => {
  const word = unit === 'g' ? 'gram' : unit === 'kg' ? 'kilogram' : 'liter';
  return `${value} ${word}${value === 1 ? '' : 's'}`;
};
// At least 10 times bigger or smaller.
const farApart = (x: number, y: number) => Math.max(x, y) / Math.min(x, y) >= 10;
const capitalized = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** Amounts to offer as wrong estimates for a thing, each at least 10 times off. */
function wrongEstimates(r: Rng, t: Thing): [string, string, string] {
  const units: Unit[] = t.unit === 'L' ? ['L'] : ['g', 'kg'];
  const far = units.flatMap((unit) =>
    ROUND_AMOUNTS.filter((value) => (unit !== 'g' || value < 1000) && farApart(base({ value, unit }), base(t))).map((value) => unitWord(value, unit))
  );
  // The named mistakes first: grams and kilograms swapped, or grams for a liquid.
  const swapped = t.unit === 'g' ? unitWord(t.value, 'kg') : t.unit === 'kg' ? unitWord(t.value, 'g') : unitWord(t.value, 'g');
  const [x, y] = r.shuffle(far.filter((w) => w !== swapped));
  return [swapped, x!, y!];
}

function estimateWhy(t: Thing): string {
  const name = capitalized(t.name);
  if (t.unit === 'L') {
    return `${name} holds about ${unitWord(t.value, 'L')}, about as much as ${t.value} one-liter bottles of water. Liters measure how much liquid something holds; grams measure mass.`;
  }
  const mass = `${name} has a mass of about ${unitWord(t.value, t.unit)}.`;
  if (t.unit === 'kg') {
    const bottles = t.value === 1 ? 'That is about as heavy as a 1-liter bottle of water.' : `That is about as heavy as ${t.value} one-liter bottles of water, which are about 1 kilogram each.`;
    return `${mass} ${bottles} Grams are for light things, and kilograms are for heavier things.`;
  }
  const compare =
    t.value < 20
      ? `That is about as heavy as ${t.value} paper clips, which are about 1 gram each.`
      : 'That is heavier than a paper clip (about 1 gram) but lighter than a 1-liter bottle of water (about 1 kilogram).';
  return `${mass} ${compare} Grams are for light things, and kilograms are for heavier things.`;
}

const MASS_HINT = 'A paper clip is about a gram, and a big bottle of water is about a kilogram. Compare it with those.';
const LIQUID_HINT = 'A big bottle of water from the store holds about a liter. About how many of those would fill it?';

// A right option much longer than every wrong one is a cue (answerCues).
const longestCue = (right: string, wrong: readonly string[]) => {
  const longest = Math.max(...wrong.map((w) => w.length));
  return right.length >= longest * 1.25 && right.length - longest >= 8;
};

interface Story {
  prompt: string;
  answer: number;
  work: string;
}

const STORIES: ((r: Rng, name: string) => Story)[] = [
  (r, name) => {
    const x = 10 * r.int(10, 50);
    const y = 10 * r.int(10, 100 - x / 10);
    return {
      prompt: `${name} has two packages. One has a mass of ${x} grams, and the other has a mass of ${y} grams. What is their total mass in grams?`,
      answer: x + y,
      work: `${x} + ${y} = ${x + y}, so their total mass is ${x + y} grams.`,
    };
  },
  (r, name) => {
    const x = r.int(10, 80);
    const y = r.int(5, 20);
    return {
      prompt: `A fish tank has ${x} liters of water. ${name} adds ${y} more liters. How many liters of water are in the tank now?`,
      answer: x + y,
      work: `${x} + ${y} = ${x + y}, so the tank has ${x + y} liters now.`,
    };
  },
  (r, name) => {
    const x = r.int(6, 12);
    const y = r.int(2, x - 1);
    return {
      prompt: `A big pot holds ${x} liters of soup. ${name} serves ${y} liters. How many liters of soup are left?`,
      answer: x - y,
      work: `${x} − ${y} = ${x - y}, so ${x - y} liters of soup are left.`,
    };
  },
  (r, name) => {
    const x = 100 * r.int(5, 10);
    const y = 10 * r.int(5, x / 10 - 5);
    return {
      prompt: `A bag of flour has a mass of ${x} grams. ${name} uses ${y} grams to bake bread. How many grams of flour are left?`,
      answer: x - y,
      work: `${x} − ${y} = ${x - y}, so ${x - y} grams of flour are left.`,
    };
  },
  (r, name) => {
    const x = r.int(2, 9);
    const n = r.int(2, 9);
    const what = r.pick(['rice', 'beans', 'sand', 'soil']);
    return {
      prompt: `Each bag of ${what} has a mass of ${x} kilograms. ${name} buys ${n} bags. What is the total mass of the bags in kilograms?`,
      answer: x * n,
      work: `${n} bags of ${x} kilograms is ${n} × ${x} = ${x * n} kilograms.`,
    };
  },
  (r, name) => {
    const x = r.int(2, 9);
    const n = r.int(2, 9);
    return {
      prompt: `Each cooler holds ${x} liters of lemonade. ${name} fills ${n} coolers. How many liters of lemonade is that in all?`,
      answer: x * n,
      work: `${n} coolers of ${x} liters is ${n} × ${x} = ${x * n} liters.`,
    };
  },
  (r, name) => {
    const n = r.int(2, 9);
    const q = r.int(2, 9);
    return {
      prompt: `${name} pours ${n * q} liters of water equally into ${n} buckets. How many liters are in each bucket?`,
      answer: q,
      work: `${n * q} ÷ ${n} = ${q}, so each bucket has ${q} liters.`,
    };
  },
  (r, name) => {
    const n = r.int(2, 9);
    const q = r.int(2, 9);
    return {
      prompt: `${name} shares ${n * q} kilograms of potatoes equally among ${n} bags. How many kilograms go in each bag?`,
      answer: q,
      work: `${n * q} ÷ ${n} = ${q}, so each bag has ${q} kilograms.`,
    };
  },
];

export const massVolumeFamilies: ItemFamily[] = [
  {
    ...common,
    id: 'math-3-mass-liquid-volume.estimate',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['measurement', 'mass', 'liquid-volume', 'estimation'],
    generate(r): FamilyItem {
      const liquid = r.int(0, 3) === 0;
      const pool = liquid ? CAPACITIES : MASSES;
      const t = r.pick(pool);
      const hint = liquid ? LIQUID_HINT : MASS_HINT;
      if (r.int(0, 1) === 0) {
        return {
          type: 'multiple_choice',
          prompt: liquid ? `About how much water does ${t.name} hold?` : `About how much mass does ${t.name} have?`,
          correct: unitWord(t.value, t.unit),
          wrong: wrongEstimates(r, t),
          explanation: estimateWhy(t),
          hint,
        };
      }
      // The other way round: which thing is about this much? The wrong things
      // are at least 10 times off.
      for (;;) {
        const others = r.shuffle(pool.filter((o) => farApart(base(o), base(t)))).slice(0, 3);
        if (longestCue(t.name, others.map((o) => o.name))) continue;
        const lighter = others.filter((o) => base(o) < base(t)).map((o) => o.name);
        const heavier = others.filter((o) => base(o) > base(t)).map((o) => o.name);
        const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0]!);
        const sentence = (xs: string[], comparison: string) =>
          `${capitalized(list(xs))} ${liquid ? (xs.length === 1 ? 'holds' : 'hold') : xs.length === 1 ? 'is' : 'are'} ${comparison}.`;
        const compare = [
          lighter.length ? sentence(lighter, liquid ? 'much less' : 'much lighter') : '',
          heavier.length ? sentence(heavier, liquid ? 'much more' : 'much heavier') : '',
        ]
          .filter(Boolean)
          .join(' ');
        return {
          type: 'multiple_choice',
          prompt: liquid ? `Which holds about ${unitWord(t.value, 'L')} of water?` : `Which has a mass of about ${unitWord(t.value, t.unit)}?`,
          correct: capitalized(t.name),
          wrong: others.map((o) => capitalized(o.name)) as [string, string, string],
          explanation: `${estimateWhy(t)} ${compare}`,
          hint,
        };
      }
    },
  },
  {
    ...common,
    id: 'math-3-mass-liquid-volume.one-step',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['measurement', 'mass', 'liquid-volume', 'word-problem'],
    generate(r): FamilyItem {
      const s = r.pick(STORIES)(r, r.pick(NAMES));
      return {
        type: 'fill_blank',
        prompt: s.prompt,
        answer: s.answer,
        explanation: s.work,
        hint: 'Are you putting amounts together, taking some away, finding the total of equal amounts, or sharing equally?',
      };
    },
  },
];
