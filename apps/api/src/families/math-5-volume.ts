/**
 * Grade 5 volume, built to the item specs in content/specs/math/5/MD.md:
 * - math-5-volume-cubes: CCSS 5.MD.C.3, 5.MD.C.4, 5.MD.C.5 (a and c), on boxes
 *   drawn from unit cubes;
 * - math-5-volume: CCSS 5.MD.C.5 (b and c), with the formulas. Its
 *   stored questions give a box's three edges; these add base × height, a
 *   missing edge, and shapes made of two boxes.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { CubesFigure } from './figures.js';
import type { Rng } from './rng.js';

const MD3 = 'CCSS.MATH.CONTENT.5.MD.C.3';
const MD4 = 'CCSS.MATH.CONTENT.5.MD.C.4';
const MD5 = 'CCSS.MATH.CONTENT.5.MD.C.5';

const cubes = { version: 1, skillId: 'math-5-volume-cubes', subject: 'math' as const, gradeLevel: '5' };
const formulas = { version: 1, skillId: 'math-5-volume', subject: 'math' as const, gradeLevel: '5' };

type Box = CubesFigure['boxes'][number];

const CUBE_UNITS: { cube: string; volume: string }[] = [
  { cube: 'unit cubes', volume: 'cubic units' },
  { cube: '1-centimeter cubes', volume: 'cubic centimeters' },
  { cube: '1-inch cubes', volume: 'cubic inches' },
];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const sizeOf = (b: Box) => `${plural(b.length, 'cube')} long, ${plural(b.width, 'cube')} wide and ${plural(b.height, 'cube')} tall`;
const oneBox = (b: Box): CubesFigure => ({ kind: 'cubes', boxes: [b], description: `A box built from cubes, ${sizeOf(b)}.` });

/** A box from 2 to 6 cubes long, 2 to 4 wide and 2 to 5 tall. */
const box = (r: Rng): Box => ({ length: r.int(2, 6), width: r.int(2, 4), height: r.int(2, 5) });

const UNITS: { one: string; many: string }[] = [
  { one: 'centimeter', many: 'centimeters' },
  { one: 'inch', many: 'inches' },
  { one: 'foot', many: 'feet' },
  { one: 'meter', many: 'meters' },
];
const square = (u: { one: string; many: string }) => `square ${u.many}`;
const cubic = (u: { one: string; many: string }) => `cubic ${u.many}`;

// Each thing keeps to the sizes its context has: a cereal box in inches, a crate in feet.
const BOXES: { thing: string; unit: { one: string; many: string }; base: [number, number]; height: [number, number] }[] = [
  { thing: 'A cereal box', unit: UNITS[1]!, base: [18, 40], height: [8, 12] },
  { thing: 'A shipping box', unit: UNITS[1]!, base: [60, 150], height: [6, 12] },
  { thing: 'A storage crate', unit: UNITS[2]!, base: [6, 16], height: [2, 4] },
  { thing: 'A garden planter', unit: UNITS[2]!, base: [8, 24], height: [2, 3] },
  { thing: 'A jewelry box', unit: UNITS[0]!, base: [40, 120], height: [4, 9] },
  { thing: 'A fish tank', unit: UNITS[1]!, base: [120, 300], height: [10, 16] },
];

// Three edges in a context's own unit: a toy box in feet, a juice box in centimeters.
const EDGES: { thing: string; unit: { one: string; many: string }; max: [number, number, number] }[] = [
  { thing: 'A toy box', unit: UNITS[2]!, max: [5, 3, 3] },
  { thing: 'A juice box', unit: UNITS[0]!, max: [8, 6, 12] },
  { thing: 'A sandbox', unit: UNITS[2]!, max: [10, 8, 2] },
  { thing: 'A brick', unit: UNITS[1]!, max: [9, 5, 4] },
  { thing: 'A shoebox', unit: UNITS[1]!, max: [14, 9, 6] },
  { thing: 'A shipping container', unit: UNITS[3]!, max: [12, 3, 3] },
];

type Edges = [number, number, number];

// Two box-shaped parts side by side, measured in one unit. A tower's top box fits on its bottom box; a pool's deep part is deeper.
const SHAPES: { text: (u: string, p: string, q: string) => string; unit: { one: string; many: string }; max: number; up: string; fits?: (p: Edges, q: Edges) => boolean }[] = [
  { unit: UNITS[3]!, max: 20, up: 'tall', text: (u, p, q) => `A building has two parts, each shaped like a box. One part is ${p}. The other part is ${q}. What is the volume of the building, in cubic ${u}?` },
  { unit: UNITS[2]!, max: 8, up: 'tall', text: (u, p, q) => `A garden planter is made of two box-shaped beds that touch. One bed is ${p}. The other is ${q}. How many cubic ${u} of soil fill both beds?` },
  { unit: UNITS[0]!, max: 12, up: 'tall', fits: (p, q) => q[0] <= p[0] && q[1] <= p[1], text: (u, p, q) => `A block tower is made of two boxes, one on top of the other. The bottom box is ${p}. The top box is ${q}. What is the volume of the tower, in cubic ${u}?` },
  { unit: UNITS[2]!, max: 10, up: 'deep', fits: (p, q) => q[2] > p[2], text: (u, p, q) => `A swimming pool has a shallow part and a deep part, each shaped like a box. The shallow part is ${p}. The deep part is ${q}. How many cubic ${u} of water fill the pool?` },
];

export const volumeFamilies: ItemFamily[] = [
  {
    ...cubes,
    id: 'math-5-volume-cubes.count-cubes',
    standards: [MD3, MD4],
    dok: 1,
    difficultyTier: 'easy',
    tags: ['volume', 'unit-cubes'],
    generate(r): FamilyItem {
      const b = box(r);
      const { cube, volume } = r.pick(CUBE_UNITS);
      const layer = b.length * b.width;
      const v = layer * b.height;
      return {
        type: 'fill_blank',
        prompt: `This box is packed with ${cube}, with no gaps. What is its volume, in ${volume}?`,
        answer: v,
        explanation: `The bottom layer has ${b.length} × ${b.width} = ${layer} cubes, and there are ${b.height} layers: ${layer} × ${b.height} = ${v}. The box holds ${v} cubes, so its volume is ${v} ${volume}.`,
        hint: 'How many cubes are in the bottom layer? How many layers are there?',
        figure: oneBox(b),
      };
    },
  },
  {
    ...cubes,
    id: 'math-5-volume-cubes.layers',
    standards: [MD5],
    dok: 2,
    difficultyTier: 'medium',
    tags: ['volume', 'unit-cubes', 'expressions'],
    generate(r): FamilyItem {
      for (;;) {
        const b = box(r);
        const { length: l, width: w, height: h } = b;
        const v = l * w * h;
        const right = r.int(0, 1) === 0 ? `${l} × ${w} × ${h}` : `${l * w} × ${h}`;
        // The edges added, one layer only, the front and side added up the layers, and the layers added on.
        const choices: [string, number][] = [
          [`${l} + ${w} + ${h}`, l + w + h],
          [`${l} × ${w}`, l * w],
          [`(${l} + ${w}) × ${h}`, (l + w) * h],
          [`${l * w} + ${h}`, l * w + h],
        ];
        const wrong = r.shuffle(choices).slice(0, 3);
        const values = [v, ...wrong.map(([, x]) => x)];
        if (new Set(values).size !== 4) continue;
        return {
          type: 'multiple_choice',
          prompt: 'This box is built from unit cubes. Which expression gives its volume in cubic units?',
          correct: right,
          wrong: wrong.map(([t]) => t) as [string, string, string],
          explanation: `The bottom layer is ${l} cubes long and ${w} cubes wide, so it has ${l} × ${w} = ${l * w} cubes. There are ${h} layers like it, so the volume is ${l} × ${w} × ${h} = ${l * w} × ${h} = ${v} cubic units.`,
          hint: 'Count the cubes in one layer. Then think about how many layers there are.',
          figure: oneBox(b),
        };
      }
    },
  },
  {
    ...cubes,
    id: 'math-5-volume-cubes.two-boxes',
    standards: [MD5],
    dok: 2,
    difficultyTier: 'hard',
    tags: ['volume', 'unit-cubes', 'composite'],
    generate(r): FamilyItem {
      for (;;) {
        const width = r.int(2, 4);
        const left: Box = { length: r.int(2, 4), width, height: r.int(1, 5) };
        const right: Box = { length: r.int(2, 4), width, height: r.int(1, 5) };
        if (left.height === right.height) continue;
        const { cube, volume } = r.pick(CUBE_UNITS);
        const [v1, v2] = [left, right].map((b) => b.length * b.width * b.height) as [number, number];
        return {
          type: 'fill_blank',
          prompt: `This shape is made of two boxes packed with ${cube}. What is its volume, in ${volume}?`,
          answer: v1 + v2,
          explanation: `Find the volume of each box, then add them. The left box is ${left.length} × ${width} × ${left.height} = ${v1}. The right box is ${right.length} × ${width} × ${right.height} = ${v2}. Together: ${v1} + ${v2} = ${v1 + v2} ${volume}.`,
          hint: 'Find the volume of each box first.',
          figure: {
            kind: 'cubes',
            boxes: [left, right],
            description: `A shape made of two boxes of cubes, side by side, with their fronts lined up. The left box is ${sizeOf(left)}. The right box is ${sizeOf(right)}.`,
          },
        };
      }
    },
  },
  {
    ...formulas,
    id: 'math-5-volume.base-times-height',
    standards: [MD5],
    dok: 1,
    difficultyTier: 'medium',
    tags: ['volume', 'formula'],
    generate(r): FamilyItem {
      const c = r.pick(BOXES);
      const base = r.int(...c.base);
      const h = r.int(...c.height);
      const v = base * h;
      const u = c.unit;
      if (r.int(0, 1) === 0) {
        return {
          type: 'fill_blank',
          prompt: `${c.thing} has a base with an area of ${base} ${square(u)}. It is ${h} ${u.many} tall. What is its volume, in ${cubic(u)}?`,
          answer: v,
          explanation: `Volume = area of the base × height. ${base} × ${h} = ${v}, so the volume is ${v} ${cubic(u)}.`,
          hint: 'The volume of a box is the area of its base times its height.',
        };
      }
      return {
        type: 'fill_blank',
        prompt: `${c.thing} has a volume of ${v.toLocaleString('en-US')} ${cubic(u)}. Its base has an area of ${base} ${square(u)}. How tall is it, in ${u.many}?`,
        answer: h,
        explanation: `Volume = area of the base × height, so the height is the volume divided by the area of the base. ${v.toLocaleString('en-US')} ÷ ${base} = ${h}, so it is ${h} ${u.many} tall.`,
        hint: 'Volume = area of the base × height. Which number times the base gives the volume?',
      };
    },
  },
  {
    ...formulas,
    id: 'math-5-volume.missing-edge',
    standards: [MD5],
    dok: 2,
    difficultyTier: 'hard',
    tags: ['volume', 'formula'],
    generate(r): FamilyItem {
      const c = r.pick(EDGES);
      const [l, w, h] = c.max.map((m) => r.int(2, m)) as [number, number, number];
      const v = l * w * h;
      const u = c.unit;
      const len = (n: number) => `${n} ${u.many}`;
      const ask = r.int(0, 2);
      const [given, missing] =
        ask === 0
          ? [`${len(l)} long and ${len(w)} wide`, { word: 'tall', n: h, rest: l * w, known: `${l} × ${w}` }]
          : ask === 1
            ? [`${len(l)} long and ${len(h)} tall`, { word: 'wide', n: w, rest: l * h, known: `${l} × ${h}` }]
            : [`${len(w)} wide and ${len(h)} tall`, { word: 'long', n: l, rest: w * h, known: `${w} × ${h}` }];
      return {
        type: 'fill_blank',
        prompt: `${c.thing} is ${given}. Its volume is ${v} ${cubic(u)}. How ${missing.word} is it, in ${u.many}?`,
        answer: missing.n,
        explanation: `Volume = length × width × height. The two edges you know multiply to ${missing.known} = ${missing.rest}, and ${missing.rest} × ${missing.n} = ${v}. So it is ${len(missing.n)} ${missing.word}.`,
        hint: `Multiply the two edges you know. Which number times that gives ${v}?`,
      };
    },
  },
  {
    ...formulas,
    id: 'math-5-volume.two-parts',
    standards: [MD5],
    dok: 2,
    difficultyTier: 'hard',
    tags: ['volume', 'formula', 'composite', 'word-problem'],
    generate(r): FamilyItem {
      const c = r.pick(SHAPES);
      const u = c.unit;
      const edges = (): Edges => [r.int(2, c.max), r.int(2, c.max), r.int(1, Math.ceil(c.max / 2))];
      let [p, q] = [edges(), edges()];
      while (c.fits && !c.fits(p, q)) [p, q] = [edges(), edges()];
      const [v1, v2] = [p, q].map(([l, w, h]) => l * w * h) as [number, number];
      const say = ([l, w, h]: Edges) => `${l} ${u.many} long, ${w} ${u.many} wide and ${h} ${h === 1 ? u.one : u.many} ${c.up}`;
      return {
        type: 'fill_blank',
        prompt: c.text(u.many, say(p), say(q)),
        answer: v1 + v2,
        explanation: `Find the volume of each part, then add. One part is ${p.join(' × ')} = ${v1}, and the other is ${q.join(' × ')} = ${v2}. Together: ${v1} + ${v2} = ${v1 + v2} cubic ${u.many}.`,
        hint: 'Find the volume of each part with length × width × height.',
      };
    },
  },
];
