/**
 * math-3-fractions-number-line: CCSS 3.NF.A.2, built to the item spec in
 * content/specs/math/3/NF.md. The number line is a figure sent as data
 * (`prompt.figure`) and drawn by the browser; it shows exactly what the
 * student needs and nothing more. Wrong options come from the misconceptions
 * the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { NumberLineFigure } from './figures.js';
import type { Rng } from './rng.js';

const NF2 = 'CCSS.MATH.CONTENT.3.NF.A.2';

const common = {
  version: 1,
  skillId: 'math-3-fractions-number-line',
  subject: 'math' as const,
  gradeLevel: '3',
};

const DENOMINATORS = [2, 3, 4, 6, 8];
// Not A–D: the answer tiles are lettered A–D, and "B. Point C" would confuse.
const LETTERS = ['P', 'Q', 'R', 'S'];

/** A line from 0 to 1, or to 2, with at most `maxTicks` parts, so lettered points don't crowd. */
function line(r: Rng, maxTicks: number) {
  for (;;) {
    const parts = r.pick(DENOMINATORS);
    const wholes = r.int(0, 2) === 0 ? 2 : 1;
    if (parts * wholes <= maxTicks) return { parts, wholes, ticks: parts * wholes };
  }
}

/** A tick that isn't a whole number, so its fraction has one right name here. */
const fractionTick = (r: Rng, parts: number, ticks: number) => {
  for (;;) {
    const t = r.int(1, ticks - 1);
    if (t % parts !== 0) return t;
  }
};

const wholeLabels = (wholes: number, parts: number) => Array.from({ length: wholes + 1 }, (_, w) => ({ at: w * parts, text: String(w) }));
const spanText = (wholes: number) => `from 0 to ${wholes}`;
const partsText = (wholes: number, parts: number) => (wholes === 1 ? `${parts} equal parts` : `${parts} equal parts in each whole`);

const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function figure(wholes: number, parts: number, points: { at: number; name: string }[]): NumberLineFigure {
  const where = points.map((p) => `Point ${p.name} is ${many(p.at, 'part')} after 0.`).join(' ');
  return {
    kind: 'number-line',
    wholes,
    parts,
    labels: wholeLabels(wholes, parts),
    points,
    description: `A number line ${spanText(wholes)}, split into ${partsText(wholes, parts)}.${where ? ` ${where}` : ''}`,
  };
}

const COUNT_SPACES = 'Count the spaces between the marks, not the marks themselves.';

/** The spec's misconceptions for a/b, minus any that would also be right. */
function wrongFractions(a: number, b: number): string[] {
  const right = `${a}/${b}`;
  const candidates = [
    `${a}/${b + 1}`, // counts tick marks instead of spaces
    `${a + 1}/${b}`, // counts the 0 mark as the first jump
    `1/${b}`, // names the size of one part
    `${b}/${a}`, // writes the fraction upside down
  ];
  return [...new Set(candidates)].filter((c) => c !== right);
}

export const numberLineFamilies: ItemFamily[] = [
  {
    ...common,
    standards: [NF2],
    id: 'math-3-fractions-number-line.name-point',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['fractions', 'number-line'],
    generate(r): FamilyItem {
      // One point, so even 16 parts leave room for its letter.
      const { parts, wholes, ticks } = line(r, 16);
      const a = fractionTick(r, parts, ticks);
      const wrong = r.shuffle(wrongFractions(a, parts)).slice(0, 3) as [string, string, string];
      return {
        type: 'multiple_choice',
        prompt: 'What fraction is at point P?',
        figure: figure(wholes, parts, [{ at: a, name: 'P' }]),
        correct: `${a}/${parts}`,
        wrong,
        explanation: `Each whole is split into ${parts} equal parts, so each part is 1/${parts}. Point P is ${many(a, 'part')} after 0, so it is at ${a}/${parts}. ${COUNT_SPACES}`,
        hint: 'How many equal parts is the space from 0 to 1 split into? Then count the parts from 0 to point P.',
      };
    },
  },
  {
    ...common,
    standards: [NF2],
    id: 'math-3-fractions-number-line.find-point',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['fractions', 'number-line'],
    generate(r): FamilyItem {
      // At least 6 parts, so four points fit on the marks between the ends.
      let l = line(r, 12);
      while (l.ticks < 6) l = line(r, 12);
      const { parts, wholes, ticks } = l;
      const a = fractionTick(r, parts, ticks);
      // Wrong points where the misconceptions land first: one part short
      // (counting the 0 mark), one part too far, and one part from 0.
      const likely = r.shuffle([...new Set([a - 1, a + 1, 1])].filter((t) => t >= 1 && t < ticks && t !== a));
      const rest = r.shuffle(Array.from({ length: ticks - 1 }, (_, i) => i + 1).filter((t) => t !== a && !likely.includes(t)));
      const decoys = [...likely, ...rest].slice(0, 3);
      const names = r.shuffle(LETTERS);
      const points = [a, ...decoys].map((at, i) => ({ at, name: names[i]! })).sort((x, y) => x.at - y.at);
      const target = names[0]!;
      return {
        type: 'multiple_choice',
        prompt: `Which point is at ${a}/${parts}?`,
        figure: figure(wholes, parts, points),
        correct: `Point ${target}`,
        wrong: names.slice(1).map((n) => `Point ${n}`) as [string, string, string],
        explanation: `Each whole is split into ${parts} equal parts, so each part is 1/${parts}. ${a}/${parts} is ${many(a, 'part')} after 0, which is point ${target}. ${COUNT_SPACES}`,
        hint: `Start at 0 and count ${many(a, 'jump')} of 1/${parts}.`,
      };
    },
  },
  {
    ...common,
    standards: [NF2],
    id: 'math-3-fractions-number-line.jumps',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'number-line'],
    generate(r): FamilyItem {
      const { parts, wholes, ticks } = line(r, 16);
      const a = fractionTick(r, parts, ticks);
      const wrong = r.shuffle(wrongFractions(a, parts)).slice(0, 3) as [string, string, string];
      return {
        type: 'multiple_choice',
        prompt: `A number line ${spanText(wholes)} is split into ${partsText(wholes, parts)}. Starting at 0, you jump ${many(a, 'part')}. Where do you land?`,
        figure: figure(wholes, parts, []),
        correct: `${a}/${parts}`,
        wrong,
        explanation: `Each part is 1/${parts} of a whole, so ${many(a, 'jump')} of 1/${parts} ${a === 1 ? 'lands' : 'land'} on ${a}/${parts}.`,
        hint: 'How big is one part?',
      };
    },
  },
];
