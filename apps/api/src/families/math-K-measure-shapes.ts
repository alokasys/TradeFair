/**
 * Kindergarten measurement, data and shapes (K.MD.A.1–2, K.MD.B.3, K.G.A.3,
 * K.G.B.5): comparing two things directly, what can be measured, sorting and
 * counting, flat and solid shapes, and building shapes from sticks and clay
 * balls. Choices are a picture with its word ("🐘 elephant"), which Read aloud
 * says, so a child who can't read yet can answer.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { nearby } from './prek.js';

const base = { version: 1, gradeLevel: 'K', subject: 'math' as const, dok: 1 as const, difficultyTier: 'easy' as const };
const NAMES = ['Ana', 'Ben', 'Mia', 'Leo', 'Sam', 'Zoe', 'Max', 'Eva', 'Kai', 'Ivy'];
const an = (word: string) => `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`;
const choice = (t: { e: string; one: string }) => `${t.e} ${t.one}`;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const list = (xs: string[]) => (xs.length <= 2 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

type Thing = { e: string; one: string; size: number };
// Rough real sizes, only ever compared at least two times apart:
// grams, centimeters long, centimeters tall, milliliters held.
const ATTRIBUTES: { more: string; less: string; think: string; things: Thing[] }[] = [
  {
    more: 'heavier',
    less: 'lighter',
    think: 'Think about lifting each one.',
    things: [
      { e: '🪶', one: 'feather', size: 1 },
      { e: '✏️', one: 'pencil', size: 6 },
      { e: '🍎', one: 'apple', size: 150 },
      { e: '📕', one: 'book', size: 600 },
      { e: '🐱', one: 'cat', size: 4000 },
      { e: '🧒', one: 'child', size: 20000 },
      { e: '🐴', one: 'horse', size: 500000 },
      { e: '🐘', one: 'elephant', size: 5000000 },
    ],
  },
  {
    more: 'longer',
    less: 'shorter',
    think: 'Think about laying each one down from end to end.',
    things: [
      { e: '📎', one: 'paper clip', size: 3 },
      { e: '🖍️', one: 'crayon', size: 9 },
      { e: '✏️', one: 'pencil', size: 18 },
      { e: '📏', one: 'ruler', size: 30 },
      { e: '🐍', one: 'snake', size: 200 },
      { e: '🚌', one: 'bus', size: 1200 },
      { e: '🚂', one: 'train', size: 5000 },
    ],
  },
  {
    more: 'taller',
    less: 'shorter',
    think: 'Think about standing each one up next to the other.',
    things: [
      { e: '🐌', one: 'snail', size: 2 },
      { e: '🐭', one: 'mouse', size: 5 },
      { e: '🐱', one: 'cat', size: 25 },
      { e: '🧒', one: 'child', size: 110 },
      { e: '🦒', one: 'giraffe', size: 500 },
      { e: '🏢', one: 'building', size: 5000 },
    ],
  },
  {
    more: 'holds more than',
    less: 'holds less than',
    think: 'Think about filling each one with water.',
    things: [
      { e: '🥄', one: 'spoon', size: 15 },
      { e: '☕', one: 'cup', size: 250 },
      { e: '🫖', one: 'teapot', size: 1000 },
      { e: '🪣', one: 'bucket', size: 10000 },
      { e: '🛁', one: 'bathtub', size: 200000 },
    ],
  },
];

// What can be measured about a thing, and what can't (K.MD.A.1).
const MEASURES: Record<string, string> = { long: 'how long it is', tall: 'how tall it is', heavy: 'how heavy it is', holds: 'how much it holds' };
const NOT_MEASURES = ['what color it is', 'what it is called', 'who it belongs to', 'what it smells like', 'if it is pretty', 'where it came from'];
const OBJECTS: { e: string; one: string; can: (keyof typeof MEASURES)[] }[] = [
  { e: '🖍️', one: 'crayon', can: ['long', 'heavy'] },
  { e: '🎒', one: 'backpack', can: ['heavy', 'holds'] },
  { e: '🌳', one: 'tree', can: ['tall', 'heavy'] },
  { e: '🐍', one: 'snake', can: ['long', 'heavy'] },
  { e: '🪣', one: 'bucket', can: ['holds', 'heavy', 'tall'] },
  { e: '☕', one: 'cup', can: ['holds', 'heavy'] },
  { e: '🦒', one: 'giraffe', can: ['tall', 'heavy'] },
  { e: '📏', one: 'ruler', can: ['long'] },
  { e: '🎃', one: 'pumpkin', can: ['heavy'] },
  { e: '🛁', one: 'bathtub', can: ['holds', 'long'] },
];

const KINDS: { all: string; kinds: { e: string; one: string; many: string }[] }[] = [
  { all: 'fruit', kinds: [{ e: '🍎', one: 'apple', many: 'apples' }, { e: '🍌', one: 'banana', many: 'bananas' }, { e: '🍐', one: 'pear', many: 'pears' }, { e: '🍓', one: 'strawberry', many: 'strawberries' }] },
  { all: 'animals', kinds: [{ e: '🐶', one: 'dog', many: 'dogs' }, { e: '🐱', one: 'cat', many: 'cats' }, { e: '🐰', one: 'rabbit', many: 'rabbits' }, { e: '🐸', one: 'frog', many: 'frogs' }] },
  { all: 'toys', kinds: [{ e: '🧸', one: 'teddy bear', many: 'teddy bears' }, { e: '⚽', one: 'ball', many: 'balls' }, { e: '🪁', one: 'kite', many: 'kites' }, { e: '🚂', one: 'toy train', many: 'toy trains' }] },
  { all: 'shapes', kinds: [{ e: '🔺', one: 'triangle', many: 'triangles' }, { e: '🟦', one: 'square', many: 'squares' }, { e: '⭐', one: 'star', many: 'stars' }, { e: '❤️', one: 'heart', many: 'hearts' }] },
  { all: 'vehicles', kinds: [{ e: '🚗', one: 'car', many: 'cars' }, { e: '🚌', one: 'bus', many: 'buses' }, { e: '🚲', one: 'bike', many: 'bikes' }, { e: '🚜', one: 'tractor', many: 'tractors' }] },
];

/** Pictures of several kinds in a shuffled order, in rows of five. */
function mixed(r: Rng, counts: { e: string; n: number }[]): string {
  const all = r.shuffle(counts.flatMap((c) => Array.from({ length: c.n }, () => c.e)));
  return Array.from({ length: Math.ceil(all.length / 5) }, (_, i) => all.slice(i * 5, i * 5 + 5).join('')).join(' ');
}

// Flat shapes are drawn as flat tiles; no circles, which some phones draw as shiny balls.
const FLAT = [
  { e: '🟥', one: 'square' },
  { e: '🟦', one: 'square' },
  { e: '🔺', one: 'triangle' },
  { e: '🔷', one: 'diamond' },
  { e: '🟩', one: 'square' },
  { e: '🔶', one: 'diamond' },
];
const SOLIDS: Record<string, { e: string; one: string }[]> = {
  sphere: [{ e: '⚽', one: 'soccer ball' }, { e: '🏀', one: 'basketball' }, { e: '🍊', one: 'orange' }, { e: '🌍', one: 'globe' }],
  cube: [{ e: '📦', one: 'box' }, { e: '🎁', one: 'present' }],
  cylinder: [{ e: '🥫', one: 'can' }, { e: '🥁', one: 'drum' }, { e: '🧻', one: 'paper roll' }],
  cone: [{ e: '🍦', one: 'ice cream' }],
};

const BUILT: { shape: string; sides: number; how: string[] }[] = [
  { shape: 'triangle', sides: 3, how: ['3 sticks', '3 sticks and 3 clay balls'] },
  { shape: 'square', sides: 4, how: ['4 sticks, all the same length', '4 sticks of the same length and 4 clay balls'] },
  { shape: 'rectangle', sides: 4, how: ['4 sticks: 2 long ones and 2 short ones', '2 long sticks, 2 short sticks and 4 clay balls'] },
  { shape: 'hexagon', sides: 6, how: ['6 sticks', '6 sticks and 6 clay balls'] },
];

export const kindergartenMeasureShapeFamilies: ItemFamily[] = [
  {
    ...base,
    skillId: 'math-K-measure',
    id: 'math-K-measure.compare',
    standards: ['CCSS.MATH.CONTENT.K.MD.A.2'],
    tags: ['measurement', 'comparing'],
    generate(r): FamilyItem {
      const a = r.pick(ATTRIBUTES);
      const sorted = [...a.things].sort((x, y) => x.size - y.size);
      // A reference with at least three things clearly on one side and one clearly on the other.
      const more = r.int(0, 1) === 0;
      const options = sorted.flatMap((ref) => {
        const below = sorted.filter((t) => t.size * 2 <= ref.size);
        const above = sorted.filter((t) => t.size >= ref.size * 2);
        return (more ? below : above).length >= 3 && (more ? above : below).length >= 1 ? [{ ref, below, above }] : [];
      });
      const { ref, below, above } = r.pick(options);
      const right = r.pick(more ? above : below);
      const wrong = r.shuffle(more ? below : above).slice(0, 3);
      const word = more ? a.more : a.less;
      const holds = word.startsWith('holds');
      return {
        type: 'multiple_choice',
        prompt: holds ? `Which one ${word} ${an(ref.one)}? ${ref.e}` : `Which one is ${word} than ${an(ref.one)}? ${ref.e}`,
        correct: choice(right),
        wrong: wrong.map(choice) as [string, string, string],
        explanation: holds
          ? `${cap(an(right.one))} ${word} ${an(ref.one)}. ${cap(list(wrong.map((t) => an(t.one))))} each ${more ? 'hold less' : 'hold more'}.`
          : `${cap(an(right.one))} is ${word} than ${an(ref.one)}. ${cap(list(wrong.map((t) => an(t.one))))} are all ${more ? a.less : a.more}.`,
        hint: a.think,
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-measure',
    id: 'math-K-measure.what-to-measure',
    standards: ['CCSS.MATH.CONTENT.K.MD.A.1'],
    tags: ['measurement', 'attributes'],
    generate(r): FamilyItem {
      const o = r.pick(OBJECTS);
      const can = r.pick(o.can);
      return {
        type: 'multiple_choice',
        prompt: `Look at the ${o.one}. What can you measure? ${o.e}`,
        correct: MEASURES[can]!,
        wrong: r.shuffle(NOT_MEASURES).slice(0, 3) as [string, string, string],
        explanation: `You can measure ${MEASURES[can]!.replace(' it ', ` ${an(o.one).replace(/^an? /, 'the ')} `)}. Color, names and who owns it are not things you measure.`,
        hint: 'Measuring tells how long, how tall, how heavy or how much.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-sort-count',
    id: 'math-K-sort-count.how-many-of',
    standards: ['CCSS.MATH.CONTENT.K.MD.B.3'],
    tags: ['data', 'sorting', 'counting'],
    generate(r): FamilyItem {
      const set = r.pick(KINDS);
      const kinds = r.shuffle(set.kinds).slice(0, r.int(2, 3));
      const counts = kinds.map((k) => ({ ...k, n: r.int(1, 7) }));
      const ask = r.pick(counts);
      const total = counts.reduce((s, c) => s + c.n, 0);
      const others = counts.filter((c) => c !== ask).map((c) => c.n);
      const out: number[] = [];
      for (const x of [total, ...others, ...nearby(r, ask.n, 1, 20)]) if (x !== ask.n && !out.includes(x)) out.push(x);
      return {
        type: 'multiple_choice',
        prompt: `Sort the ${set.all}. How many ${ask.many} are there? ${mixed(r, counts)}`,
        correct: String(ask.n),
        wrong: out.slice(0, 3).map(String) as [string, string, string],
        explanation: `Put the ${ask.many} in a group by themselves and count only them: there ${ask.n === 1 ? `is 1 ${ask.one}` : `are ${ask.n} ${ask.many}`}.`,
        hint: `Find each ${ask.one} and count only those.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-sort-count',
    id: 'math-K-sort-count.most-fewest',
    standards: ['CCSS.MATH.CONTENT.K.MD.B.3'],
    tags: ['data', 'sorting', 'comparing'],
    dok: 2,
    generate(r): FamilyItem {
      const set = r.pick(KINDS);
      const sizes = r.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 4);
      const counts = set.kinds.map((k, i) => ({ ...k, n: sizes[i]! }));
      const most = r.int(0, 1) === 0;
      const pick = most ? counts.reduce((a, b) => (b.n > a.n ? b : a)) : counts.reduce((a, b) => (b.n < a.n ? b : a));
      return {
        type: 'multiple_choice',
        prompt: `Sort the ${set.all} and count each kind. Which kind has the ${most ? 'most' : 'fewest'}? ${mixed(r, counts)}`,
        correct: `${pick.e} ${pick.many}`,
        wrong: counts.filter((c) => c !== pick).map((c) => `${c.e} ${c.many}`) as [string, string, string],
        explanation: `There ${pick.n === 1 ? `is 1 ${pick.one}` : `are ${pick.n} ${pick.many}`}. ${most ? 'Every other kind has fewer.' : 'Every other kind has more.'}`,
        hint: 'Count each kind. Which number is the ' + (most ? 'biggest' : 'smallest') + '?',
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-flat-solid',
    id: 'math-K-flat-solid.flat-or-solid',
    standards: ['CCSS.MATH.CONTENT.K.G.A.3'],
    tags: ['geometry', 'shapes'],
    generate(r): FamilyItem {
      const solids = Object.values(SOLIDS).flat();
      const askSolid = r.int(0, 1) === 0;
      const right = r.pick(askSolid ? solids : FLAT);
      const pool = askSolid ? FLAT : solids;
      const wrong: { e: string; one: string }[] = [];
      for (const t of r.shuffle(pool)) if (wrong.length < 3 && !wrong.some((w) => w.e === t.e || w.one === t.one)) wrong.push(t);
      return {
        type: 'multiple_choice',
        prompt: `Which one is ${askSolid ? 'solid' : 'flat'}?`,
        correct: choice(right),
        wrong: wrong.map(choice) as [string, string, string],
        explanation: askSolid
          ? `${cap(an(right.one))} is solid: you can hold it and turn it around. The others are flat shapes.`
          : `${cap(an(right.one))} is flat, like a shape drawn on paper. The others are solid.`,
        hint: 'Flat shapes lie on paper. Solid shapes take up space, like a ball or a box.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-flat-solid',
    id: 'math-K-flat-solid.solid-name',
    standards: ['CCSS.MATH.CONTENT.K.G.A.3', 'CCSS.MATH.CONTENT.K.G.A.2'],
    tags: ['geometry', 'shapes', 'solids'],
    generate(r): FamilyItem {
      const shape = r.pick(Object.keys(SOLIDS));
      const right = r.pick(SOLIDS[shape]!);
      const others = r.shuffle(Object.keys(SOLIDS).filter((s) => s !== shape)).map((s) => r.pick(SOLIDS[s]!));
      return {
        type: 'multiple_choice',
        prompt: `Which one is shaped like a ${shape}?`,
        correct: choice(right),
        wrong: others.map(choice) as [string, string, string],
        explanation: `${cap(an(right.one))} is shaped like a ${shape}. ${
          shape === 'sphere' ? 'A sphere is round all over, like a ball.' : shape === 'cube' ? 'A cube has 6 flat faces that are all squares.' : shape === 'cylinder' ? 'A cylinder has a flat circle at each end and a curved side.' : 'A cone has a flat circle at one end and a point at the other.'
        }`,
        hint: `Think about the shape of a ${shape}. Is it round, pointy, or boxy?`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-build-shapes',
    id: 'math-K-build-shapes.how-many',
    standards: ['CCSS.MATH.CONTENT.K.G.B.5'],
    tags: ['geometry', 'building'],
    generate(r): FamilyItem {
      const b = r.pick(BUILT);
      const name = r.pick(NAMES);
      const sticks = r.int(0, 1) === 0;
      return {
        type: 'multiple_choice',
        prompt: `${name} builds ${an(b.shape)} with sticks and clay balls. How many ${sticks ? 'sticks' : 'clay balls'} does ${name} need?`,
        correct: String(b.sides),
        wrong: nearby(r, b.sides, 1, 8).map(String) as [string, string, string],
        explanation: `${cap(an(b.shape))} has ${b.sides} sides and ${b.sides} corners, so ${name} needs ${b.sides} ${sticks ? 'sticks' : 'clay balls'}.`,
        hint: `Draw ${an(b.shape)}. Count its ${sticks ? 'sides' : 'corners'}.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-K-build-shapes',
    id: 'math-K-build-shapes.which-shape',
    standards: ['CCSS.MATH.CONTENT.K.G.B.5'],
    tags: ['geometry', 'building'],
    dok: 2,
    generate(r): FamilyItem {
      const b = r.pick(BUILT);
      const name = r.pick(NAMES);
      return {
        type: 'multiple_choice',
        prompt: `${name} makes a shape with ${r.pick(b.how)}, joined at the ends. What shape did ${name} make?`,
        correct: b.shape,
        wrong: BUILT.filter((x) => x !== b).map((x) => x.shape) as [string, string, string],
        explanation:
          b.shape === 'square'
            ? 'A square has 4 sides that are all the same length.'
            : b.shape === 'rectangle'
              ? 'A rectangle has 4 sides: 2 long sides across from each other and 2 short sides across from each other.'
              : `${cap(an(b.shape))} has ${b.sides} sides.`,
        hint: 'Count the sticks. Each stick is one side.',
      };
    },
  },
];
