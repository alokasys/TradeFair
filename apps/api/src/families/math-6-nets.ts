/**
 * Grade 6 nets and surface area, built to the item spec in
 * content/specs/math/6/G.md (CCSS 6.G.A.4): nets of rectangular prisms,
 * cubes, triangular prisms and square pyramids drawn on a grid of unit
 * squares, what they fold into, their surface areas, and the surface areas
 * of boxes in stories. Wrong options come from the misconceptions the spec
 * lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { NetFigure } from './figures.js';
import type { Rng } from './rng.js';

const base = {
  version: 1,
  skillId: 'math-6-nets-surface-area',
  subject: 'math' as const,
  gradeLevel: '6',
  standards: ['CCSS.MATH.CONTENT.6.G.A.4'],
  tags: ['geometry', 'nets', 'surface-area'],
};

type Pt = [number, number];
/** A face, with what it is: its corners, and its area as words and as a number. */
interface Face {
  corners: Pt[];
  says: string;
  area: string;
  value: number;
}
interface Solid {
  name: 'rectangular prism' | 'cube' | 'triangular prism' | 'square pyramid';
  faces: Face[];
}

const rect = (x: number, y: number, w: number, h: number): Face => ({
  corners: [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ],
  says: `a ${w} by ${h} ${w === h ? 'square' : 'rectangle'}`,
  area: `${w} × ${h}`,
  value: w * h,
});
const listed = (xs: string[]) => `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;

/** A box's net: four sides in a row, h tall, with the top and bottom on a side that is l wide. Sometimes turned on its side. */
function boxNet(r: Rng, l: number, w: number, h: number): Face[] {
  const xs = [0, w, w + l, 2 * w + l];
  const widths = [w, l, w, l];
  const faces = [...xs.map((x, i) => rect(x, w, widths[i]!, h)), rect(xs[r.pick([1, 3])]!, 0, l, w), rect(xs[r.pick([1, 3])]!, w + h, l, w)];
  if (h + 2 * w > 14 || r.int(0, 1)) return faces;
  return faces.map((f) => {
    const [w2, h2] = [f.corners[2]![0] - f.corners[0]![0], f.corners[2]![1] - f.corners[0]![1]];
    return rect(f.corners[0]![1], f.corners[0]![0], h2, w2);
  });
}

/**
 * A 3-4-5 triangular prism: its three rectangles in a row, L tall, in any order, and a right triangle on the 3 or the
 * 4 above and below. A triangle's right angle sits at the end of its rectangle that meets the rectangle as wide as its
 * other leg, the next one along or, at the end of the row, the one it wraps round to.
 */
function prismNet(r: Rng, L: number): Face[] {
  const order = r.shuffle([3, 4, 5]);
  const xs = [0, order[0]!, order[0]! + order[1]!];
  const legs = order.flatMap((a, i) => (a < 5 ? [i] : []));
  const [up, down] = [r.pick(legs), r.pick(legs)];
  const tall = (i: number) => (order[i] === 3 ? 4 : 3);
  const top = tall(up);
  const triangle = (i: number, y: number, dir: number): Face => {
    const [a, b] = [order[i]!, tall(i)];
    const atRight = order[(i + 1) % 3] === b;
    const corner: Pt = [atRight ? xs[i]! + a : xs[i]!, y];
    return {
      corners: [corner, [atRight ? xs[i]! : xs[i]! + a, y], [corner[0], y + dir * b]],
      says: 'a right triangle with legs of 3 and 4',
      area: '3 × 4 ÷ 2',
      value: (a * b) / 2,
    };
  };
  return [...order.map((a, i) => rect(xs[i]!, top, a, L)), triangle(up, top, -1), triangle(down, top + L, 1)];
}

/** A square pyramid: an s by s base with a triangle of height t on each side. */
function pyramidNet(s: number, t: number): Face[] {
  const tri = (corners: Pt[]): Face => ({ corners, says: `a triangle with a base of ${s} and a height of ${t}`, area: `${s} × ${t} ÷ 2`, value: (s * t) / 2 });
  const [a, b, m] = [t, t + s, t + s / 2];
  return [
    rect(t, t, s, s),
    tri([[a, a], [b, a], [m, 0]]),
    tri([[b, a], [b, b], [2 * t + s, m]]),
    tri([[a, b], [b, b], [m, 2 * t + s]]),
    tri([[a, a], [a, b], [0, m]]),
  ];
}

function solid(r: Rng): Solid {
  const kind = r.int(0, 3);
  if (kind === 0) {
    for (;;) {
      const [l, w, h] = [r.int(2, 5), r.int(1, 4), r.int(1, 5)];
      if (2 * (l + w) > 14 || h + 2 * w > 12 || (l === w && w === h)) continue;
      return { name: 'rectangular prism', faces: boxNet(r, l, w, h) };
    }
  }
  if (kind === 1) {
    const s = r.int(2, 3);
    return { name: 'cube', faces: boxNet(r, s, s, s) };
  }
  if (kind === 2) return { name: 'triangular prism', faces: prismNet(r, r.int(2, 4)) };
  for (;;) {
    const [s, t] = [r.pick([2, 4, 6]), r.int(2, 4)];
    if (2 * t > s && 2 * t + s <= 14) return { name: 'square pyramid', faces: pyramidNet(s, t) };
  }
}

const figureOf = (s: Solid): NetFigure => ({
  kind: 'net',
  faces: s.faces.map((f) => f.corners),
  description: `A net on a grid of 1-unit squares, with ${s.faces.length} faces: ${listed(s.faces.map((f) => f.says))}.`,
});

/** The faces' areas added, matching faces grouped: "2 × (4 × 3) + 2 × (4 × 5) + 2 × (3 × 5) = 24 + 40 + 30 = 94". */
function areaSum(faces: Face[]): string {
  const groups = new Map<string, Face[]>();
  for (const f of faces) groups.set(f.says, [...(groups.get(f.says) ?? []), f]);
  const terms = [...groups.values()].map((g) => (g.length === 1 ? g[0]!.area : `${g.length} × (${g[0]!.area})`));
  const values = [...groups.values()].map((g) => g.length * g[0]!.value);
  const total = values.reduce((x, y) => x + y, 0);
  return values.length === 1 ? `${terms[0]} = ${total}` : `${terms.join(' + ')} = ${values.join(' + ')} = ${total}`;
}

const NAMES = ['A rectangular prism', 'A cube', 'A triangular prism', 'A square pyramid', 'A triangular pyramid'];
const WHY: Record<Solid['name'], string> = {
  'rectangular prism': 'It has 6 rectangles in 3 matching pairs, so it folds into a rectangular prism.',
  cube: 'It has 6 squares, all the same size, so it folds into a cube.',
  'triangular prism': 'It has 3 rectangles and 2 matching triangles at the ends, so it folds into a triangular prism.',
  'square pyramid': 'It has a square and 4 matching triangles that fold up to meet at a point, so it folds into a square pyramid.',
};

interface Box {
  text: (l: number, w: number, h: number) => string;
  unit: string;
  sizes: [number, number];
  open?: boolean;
}
const BOXES: Box[] = [
  { text: (l, w, h) => `A gift box is ${l} inches long, ${w} inches wide and ${h} inches tall. How many square inches of wrapping paper cover it exactly, with no overlap?`, unit: 'inches', sizes: [3, 12] },
  { text: (l, w, h) => `A cereal box is ${l} inches long, ${w} inches wide and ${h} inches tall. How many square inches of cardboard cover its outside?`, unit: 'inches', sizes: [2, 12] },
  { text: (l, w, h) => `A toy chest is ${l} feet long, ${w} feet wide and ${h} feet tall. Leo paints all six faces of its outside. How many square feet does he paint?`, unit: 'feet', sizes: [2, 5] },
  { text: (l, w, h) => `A planter box with no top is ${l} feet long, ${w} feet wide and ${h} feet tall. How many square feet of wood make its bottom and four sides?`, unit: 'feet', sizes: [1, 6], open: true },
  { text: (l, w, h) => `A fish tank with no lid is ${l} inches long, ${w} inches wide and ${h} inches tall. How many square inches of glass make its bottom and four sides?`, unit: 'inches', sizes: [8, 20], open: true },
];

export const netFamilies: ItemFamily[] = [
  {
    ...base,
    id: 'math-6-nets-surface-area.which-solid',
    dok: 1,
    difficultyTier: 'easy',
    generate(r): FamilyItem {
      const s = solid(r);
      const right = `A ${s.name}`;
      const others = NAMES.filter((n) => n !== right && !(s.name === 'cube' && n === 'A rectangular prism'));
      return {
        type: 'multiple_choice',
        prompt: 'Which solid can this net be folded into?',
        correct: right,
        wrong: r.shuffle(others).slice(0, 3) as [string, string, string],
        explanation: WHY[s.name],
        hint: 'Count the faces and look at their shapes. Which solid has faces like these?',
        figure: figureOf(s),
      };
    },
  },
  {
    ...base,
    id: 'math-6-nets-surface-area.surface-area',
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const s = solid(r);
      const [one, many] = r.pick([
        ['centimeter', 'centimeters'],
        ['inch', 'inches'],
      ] as const);
      const total = s.faces.reduce((x, f) => x + f.value, 0);
      return {
        type: 'fill_blank',
        prompt: `This net folds into a ${s.name}. Each square on the grid is 1 square ${one}. What is the surface area of the ${s.name}, in square ${many}?`,
        answer: total,
        explanation: `The surface area is the area of all the faces together. Add the areas of the faces: ${areaSum(s.faces)}.`,
        hint: 'Find the area of each face from the grid, then add them all.',
        figure: figureOf(s),
      };
    },
  },
  {
    ...base,
    id: 'math-6-nets-surface-area.box-story',
    dok: 2,
    difficultyTier: 'medium',
    generate(r): FamilyItem {
      const b = r.pick(BOXES);
      for (;;) {
        const [l, w, h] = [r.int(...b.sizes), r.int(...b.sizes), r.int(...b.sizes)];
        if (new Set([l, w, h]).size < 2) continue;
        const [lw, lh, wh] = [l * w, l * h, w * h];
        const total = b.open ? lw + 2 * lh + 2 * wh : 2 * (lw + lh + wh);
        return {
          type: 'fill_blank',
          prompt: b.text(l, w, h),
          answer: total,
          explanation: b.open
            ? `With no top, there is one ${l} by ${w} bottom and two pairs of matching sides: ${l} × ${w} + 2 × (${l} × ${h}) + 2 × (${w} × ${h}) = ${lw} + ${2 * lh} + ${2 * wh} = ${total}.`
            : `A box has three pairs of matching faces: 2 × (${l} × ${w}) + 2 × (${l} × ${h}) + 2 × (${w} × ${h}) = ${2 * lw} + ${2 * lh} + ${2 * wh} = ${total}.`,
          hint: b.open
            ? 'This asks for the area of the outside, not the space inside. Which face is missing?'
            : 'This asks for the area of the outside, not the space inside. Which faces match?',
        };
      }
    },
  },
];
