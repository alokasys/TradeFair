/**
 * Grade 7 geometry: triangles from three measures (7.G.A.2), slices of boxes
 * and pyramids (7.G.A.3), and angle relationships with equations (7.G.B.5),
 * drawn on the `angle` figure; two lines that cross use its `full` option.
 */
import type { AngleFigure } from './figures.js';
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const base = { version: 1, gradeLevel: '7', subject: 'math' as const, dok: 2 as const, difficultyTier: 'medium' as const };
const std = (code: string) => `CCSS.MATH.CONTENT.7.${code}`;
const triangles = { ...base, skillId: 'math-7-construct-triangles', standards: [std('G.A.2')], tags: ['geometry', 'triangles'] };
const slices = { ...base, skillId: 'math-7-cross-sections', standards: [std('G.A.3')], tags: ['geometry', 'cross-sections'] };
const angles = { ...base, skillId: 'math-7-angle-relationships', standards: [std('G.B.5')], tags: ['geometry', 'angles', 'equations'] };

const list = (xs: string[]) => (xs.length === 1 ? xs[0]! : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

const ONE = 'Exactly one triangle';
const MANY_SIDES = 'More than one triangle, because the sides can be put in a different order';
const NONE_SHORT = 'No triangle, because the two shorter sides together are not longer than the longest';
const NONE_DIFFERENT = 'No triangle, because a triangle cannot have three sides of different lengths';
const MANY_SHAPE = 'More than one triangle, all the same shape but in different sizes';
const NONE_SUM = 'No triangle, because the angles do not add up to 180°';
const NONE_EQUAL = 'No triangle, because no two of the angles are the same size';

/** Three side lengths in centimeters that do or don't make a triangle; `flat` ones add up exactly. */
function sides(r: Rng, makes: boolean, flat = false): [number, number, number] {
  for (;;) {
    const [a, b] = [r.int(2, 12), r.int(2, 12)];
    const c = makes ? r.int(Math.abs(a - b) + 1, a + b - 1) : flat ? a + b : a + b + r.int(1, 6);
    if (c < 2 || c > 20 || new Set([a, b, c]).size < (makes ? 2 : 3)) continue;
    return r.shuffle([a, b, c]) as [number, number, number];
  }
}
const cm = (xs: number[]) => list(xs.map((x) => `${x} cm`));

export const gradeSevenGeometryFamilies: ItemFamily[] = [
  {
    ...triangles,
    id: 'math-7-construct-triangles.three-sides',
    generate(r): FamilyItem {
      const makes = r.int(0, 2) > 0;
      const s = sides(r, makes, !makes && r.int(0, 2) === 0);
      const [x, y, z] = [...s].sort((p, q) => p - q) as [number, number, number];
      return {
        type: 'multiple_choice',
        prompt: `Can you draw a triangle with sides of ${cm(s)}? If so, how many different triangles?`,
        correct: makes ? ONE : NONE_SHORT,
        wrong: (makes ? [MANY_SIDES, NONE_SHORT, NONE_DIFFERENT] : [ONE, MANY_SIDES, NONE_DIFFERENT]) as [string, string, string],
        explanation: makes
          ? `${x} + ${y} = ${x + y}, which is longer than ${z}, so the sides make a triangle. Three side lengths fix its shape and size, so there is exactly one; putting the sides in a different order only turns or flips it.`
          : `${x} + ${y} = ${x + y}, which is ${x + y === z ? 'only equal to' : 'shorter than'} ${z}. The two shorter sides can't reach across to meet, so there is no triangle.`,
        hint: 'Add the two shortest sides. Is the total longer than the longest side?',
      };
    },
  },
  {
    ...triangles,
    id: 'math-7-construct-triangles.three-angles',
    generate(r): FamilyItem {
      const makes = r.int(0, 1) === 0;
      for (;;) {
        const [a, b] = [r.int(4, 16) * 5, r.int(4, 16) * 5];
        const c = makes ? 180 - a - b : 180 - a - b + r.pick([-20, -10, 10, 20]);
        if (c < 15 || c > 140 || new Set([a, b, c]).size < 3) continue;
        const shown = r.shuffle([a, b, c]);
        return {
          type: 'multiple_choice',
          prompt: `Can you draw a triangle with angles of ${list(shown.map((d) => `${d}°`))}? If so, how many different triangles?`,
          correct: makes ? MANY_SHAPE : NONE_SUM,
          wrong: (makes ? [ONE, NONE_SUM, NONE_EQUAL] : [ONE, MANY_SHAPE, NONE_EQUAL]) as [string, string, string],
          explanation: makes
            ? `${a}° + ${b}° + ${c}° = 180°, so they can be a triangle's angles. The angles fix the shape but not the size: a bigger or smaller copy has the same angles, so there are many triangles.`
            : `${a}° + ${b}° + ${c}° = ${a + b + c}°, not 180°. A triangle's angles always add up to 180°, so there is no triangle.`,
          hint: 'Add the three angles. What must a triangle’s angles add up to?',
        };
      }
    },
  },
  {
    ...triangles,
    id: 'math-7-construct-triangles.third-side',
    generate(r): FamilyItem {
      for (;;) {
        const [a, b] = [r.int(3, 12), r.int(3, 12)];
        if (a === b) continue;
        const [lo, hi] = [Math.abs(a - b), a + b];
        if (hi - lo < 3) continue;
        const right = r.int(lo + 1, hi - 1);
        const below = Array.from({ length: lo }, (_, i) => i + 1);
        const above = Array.from({ length: 6 }, (_, i) => hi + i);
        const wrong = [lo, hi, ...r.shuffle([...below.filter((x) => x !== lo), ...above.filter((x) => x !== hi)])].slice(0, 3);
        return {
          type: 'multiple_choice',
          prompt: `A triangle has sides of ${a} cm and ${b} cm. Which could be the length of the third side?`,
          correct: `${right} cm`,
          wrong: wrong.map((x) => `${x} cm`) as [string, string, string],
          explanation: `The third side must be longer than ${Math.max(a, b)} − ${Math.min(a, b)} = ${lo} cm and shorter than ${a} + ${b} = ${hi} cm. Only ${right} cm is between them.`,
          hint: 'The two shorter sides together must be longer than the longest side. Try each choice.',
        };
      }
    },
  },
  {
    ...triangles,
    id: 'math-7-construct-triangles.which-lengths',
    dok: 1,
    generate(r): FamilyItem {
      const right = sides(r, true);
      const flat = sides(r, false, true);
      const wrong = [flat, sides(r, false), sides(r, false)];
      const said = (s: number[]) => cm(s);
      if (new Set([right, ...wrong].map(said)).size < 4) return this.generate(r);
      return {
        type: 'multiple_choice',
        prompt: 'Which three lengths can be the sides of a triangle?',
        correct: said(right),
        wrong: wrong.map(said) as [string, string, string],
        explanation: `In ${said(right)}, the two shorter sides together are longer than the longest, so they make a triangle. In each other choice, the two shorter sides add up to the longest side or less.`,
        hint: 'For each choice, add the two shortest lengths and compare the total with the longest.',
      };
    },
  },
  {
    ...slices,
    id: 'math-7-cross-sections.box',
    generate(r): FamilyItem {
      const [l, w, h] = r.shuffle(Array.from({ length: 11 }, (_, i) => i + 2)).slice(0, 3) as [number, number, number];
      const rect = (x: number, y: number) => `A rectangle ${x} cm by ${y} cm`;
      const which = r.int(0, 2);
      const where = ['parallel to its base', 'parallel to its front', 'parallel to one of its ends'][which]!;
      const answers = [rect(l, w), rect(l, h), rect(w, h)];
      return {
        type: 'multiple_choice',
        prompt: `A box is ${l} cm long, ${w} cm wide and ${h} cm tall. A flat slice is made ${where}. What shape is the cross-section?`,
        correct: answers[which]!,
        wrong: [...answers.filter((_, i) => i !== which), `A triangle ${l} cm wide and ${h} cm tall`] as [string, string, string],
        explanation: `A slice parallel to a face is the same shape and size as that face. The ${['base', 'front', 'end'][which]} is ${['long and wide', 'long and tall', 'wide and tall'][which]}, so the cross-section is ${answers[which]!.replace(/^A /, 'a ')}.`,
        hint: `Which face is the slice parallel to? Picture that face.`,
      };
    },
  },
  {
    ...slices,
    id: 'math-7-cross-sections.pyramid',
    generate(r): FamilyItem {
      const [l, w] = r.shuffle([4, 6, 8, 10, 12, 14]).slice(0, 2) as [number, number];
      const h = r.int(5, 15);
      const kind = r.int(0, 2);
      const rect = (x: number, y: number) => `A rectangle ${x} cm by ${y} cm`;
      const tri = (x: number) => `A triangle ${x} cm wide and ${h} cm tall`;
      const half = rect(l / 2, w / 2);
      const choices = [half, tri(l), tri(w), rect(l, w)];
      const correct = choices[kind]!;
      const where = [
        'parallel to its base, halfway up',
        `straight down through its top point, parallel to the ${l} cm sides of the base`,
        `straight down through its top point, parallel to the ${w} cm sides of the base`,
      ][kind]!;
      return {
        type: 'multiple_choice',
        prompt: `A pyramid has a rectangular base ${l} cm by ${w} cm and is ${h} cm tall. A flat slice is made ${where}. What shape is the cross-section?`,
        correct,
        wrong: choices.filter((c) => c !== correct) as [string, string, string],
        explanation:
          kind === 0
            ? `Halfway up, the pyramid has narrowed to half its base in each direction: ${l} ÷ 2 = ${l / 2} cm and ${w} ÷ 2 = ${w / 2} cm. So the slice is a rectangle ${l / 2} cm by ${w / 2} cm.`
            : `A slice straight down through the top point cuts the base along a line ${kind === 1 ? l : w} cm long and rises to the top, ${h} cm up. So it is a triangle ${kind === 1 ? l : w} cm wide and ${h} cm tall.`,
        hint: kind === 0 ? 'A pyramid gets narrower as it goes up. How wide is it halfway up?' : 'The slice touches the base along one line and also passes through the top point. What shape has a flat bottom and one point at the top?',
      };
    },
  },
  ...angleFamilies(),
];

// ---- 7.G.B.5: angle relationships ----

type Part = { size: number; label: string | null };
const marked = (label: string) => `an angle marked ${label}`;
const said = (p: Part) => (p.label === null ? 'an unmarked angle' : p.label.endsWith('°') ? p.label : marked(p.label));

/** Adjacent angles from 0°, filling a straight angle (180) or a right angle (90), each labelled or not. */
function split(total: 90 | 180, parts: Part[]): AngleFigure {
  const rays = parts.reduce((acc, p) => [...acc, acc.at(-1)! + p.size], [0]);
  return {
    kind: 'angle',
    rays,
    arcs: parts.flatMap((p, i) => (p.label === null ? [] : [{ from: i, to: i + 1, label: p.label }])),
    description: `A ${total === 180 ? 'straight angle' : 'right angle'} split into ${parts.length} angles. In order, they measure ${list(parts.map(said))}.`,
  };
}

/** Two lines crossing at an angle of `a` degrees, turned by `turn`; the four angles going around get these labels. */
function crossing(a: number, turn: number, labels: (string | null)[]): AngleFigure {
  const rays = [turn, turn + a, turn + 180, turn + a + 180];
  const sizes = [a, 180 - a, a, 180 - a];
  return {
    kind: 'angle',
    full: true,
    rays,
    arcs: labels.flatMap((label, i) => (label === null || i === 3 ? [] : [{ from: i, to: i + 1, label }])),
    description: `Two straight lines cross, making four angles. Going around, they are ${list(sizes.map((size, i) => said({ size, label: labels[i]! })))}.`,
  };
}

/** "3x + 10" for x's coefficient k and constant c. */
const expr = (k: number, c: number) => `${k === 1 ? '' : k}x${c > 0 ? ` + ${c}` : c < 0 ? ` − ${-c}` : ''}`;
const deg = (n: number) => `${n}°`;

/** Three wrong values of x near the answer and from the named mistakes, all whole and positive. */
function wrongX(x: number, mistakes: number[]): [string, string, string] {
  const out = [...new Set([...mistakes.filter((m) => Number.isInteger(m) && m > 0), x + 10, x - 10, x + 5, x + 20])].filter((m) => m !== x && m > 0);
  return out.slice(0, 3).map(String) as [string, string, string];
}

function angleFamilies(): ItemFamily[] {
  return [
    {
      ...angles,
      id: 'math-7-angle-relationships.straight-line',
      dok: 1,
      generate(r): FamilyItem {
        return adjacent(r, 180);
      },
    },
    {
      ...angles,
      id: 'math-7-angle-relationships.right-angle',
      dok: 1,
      generate(r): FamilyItem {
        return adjacent(r, 90);
      },
    },
    {
      ...angles,
      id: 'math-7-angle-relationships.crossing',
      generate(r): FamilyItem {
        const a = r.int(7, 29) * 5;
        if (a === 90) return this.generate(r);
        const opposite = r.int(0, 1) === 0;
        const labels: (string | null)[] = [deg(a), null, null, null];
        labels[opposite ? 2 : 1] = 'x';
        const x = opposite ? a : 180 - a;
        return {
          type: 'multiple_choice',
          prompt: 'Two straight lines cross. What is the value of x?',
          correct: String(x),
          wrong: wrongX(x, [opposite ? 180 - a : a, 360 - a, Math.abs(90 - a)]),
          explanation: opposite
            ? `The angle marked x is opposite the ${a}° angle. Opposite (vertical) angles are equal, so x = ${a}.`
            : `The angle marked x is next to the ${a}° angle, and together they make a straight line. So x + ${a} = 180, and x = ${180 - a}.`,
          hint: 'Is the angle marked x opposite the angle you know, or next to it along a line?',
          figure: crossing(a, r.int(0, 179 - a), labels),
        };
      },
    },
    {
      ...angles,
      id: 'math-7-angle-relationships.which-equation',
      generate(r): FamilyItem {
        const s = setup(r);
        const e = s.expression;
        const sums = [180, 90, 360].map((t) => `${e} + ${s.known} = ${t}`);
        const equal = `${e} = ${s.known}`;
        const right = s.kind === 'crossing-opposite' ? equal : s.kind === 'right' ? sums[1]! : sums[0]!;
        return {
          type: 'multiple_choice',
          prompt: `${s.lead} Which equation can you use to find x?`,
          correct: right,
          wrong: [equal, ...sums].filter((c) => c !== right).slice(0, 3) as [string, string, string],
          explanation: s.why,
          hint: s.hint,
          figure: s.figure,
        };
      },
    },
    {
      ...angles,
      id: 'math-7-angle-relationships.solve',
      generate(r): FamilyItem {
        const s = setup(r);
        // The wrong relationship: 90 for a straight line, 180 for a right angle, adding opposite angles, or setting neighbours equal.
        const wrongRelation = { straight: (90 - s.known - s.c) / s.k, right: (180 - s.known - s.c) / s.k, 'crossing-opposite': (180 - s.known - s.c) / s.k, 'crossing-next': (s.known - s.c) / s.k }[s.kind];
        return {
          type: 'multiple_choice',
          prompt: `${s.lead} What is the value of x?`,
          correct: String(s.x),
          wrong: wrongX(s.x, [s.angle, s.k * s.x, wrongRelation]),
          explanation: `${s.why} Solve: ${s.k === 1 ? '' : `${s.k}x = ${s.k * s.x}, so `}x = ${s.x}.`,
          hint: s.hint,
          figure: s.figure,
        };
      },
    },
  ];
}

function adjacent(r: Rng, total: 90 | 180): FamilyItem {
  for (;;) {
    // Whole degrees, every part at least 25° so its label fits.
    const n = r.int(2, 3);
    const sizes = Array.from({ length: n - 1 }, () => r.int(25, total === 90 ? 65 : 130));
    const x = total - sizes.reduce((p, q) => p + q, 0);
    if (x < 25) continue;
    const at = r.int(0, n - 1);
    const all = [...sizes];
    all.splice(at, 0, x);
    if (all.some((d) => d < 25)) continue;
    const parts = all.map((size, i) => ({ size, label: i === at ? 'x' : deg(size) }));
    const known = sizes.reduce((p, q) => p + q, 0);
    return {
      type: 'multiple_choice',
      prompt: `The angles make a ${total === 180 ? 'straight line' : 'right angle'}. What is the value of x?`,
      correct: String(x),
      wrong: wrongX(x, [(total === 180 ? 90 : 180) - known, known, 360 - known]),
      explanation: `The angles add up to ${total}°: x + ${sizes.join(' + ')} = ${total}. So x = ${total} − ${known} = ${x}.`,
      hint: `What do angles that make a ${total === 180 ? 'straight line' : 'right angle'} add up to?`,
      figure: split(total, parts),
    };
  }
}

/** A figure with one angle marked with an expression in x, and the facts that give its equation. */
function setup(r: Rng) {
  for (;;) {
    const kind = r.pick(['straight', 'right', 'crossing-opposite', 'crossing-next'] as const);
    const k = r.int(1, 4);
    const x = r.int(5, 40);
    const c = r.pick([-10, -5, 0, 5, 10, 15, 20, 30]);
    const angle = k * x + c;
    if (k === 1 && c === 0) continue;
    const total = kind === 'right' ? 90 : 180;
    const lo = kind === 'right' ? 30 : 40;
    // Never 45° or 90°: an angle of half of 90 or 180 makes "the two angles are equal" give the same x as adding up to that total.
    if (angle < lo || angle > total - lo || angle % 5 !== 0 || angle === 45 || angle === 90) continue;
    const e = expr(k, c);
    const known = kind === 'crossing-opposite' ? angle : total - angle;
    let figure: AngleFigure;
    let lead: string;
    let why: string;
    if (kind === 'straight' || kind === 'right') {
      const first = r.int(0, 1) === 0;
      const parts = first ? [{ size: angle, label: e }, { size: known, label: deg(known) }] : [{ size: known, label: deg(known) }, { size: angle, label: e }];
      figure = split(total, parts);
      lead = `The two angles make a ${kind === 'straight' ? 'straight line' : 'right angle'}.`;
      why = `Angles that make a ${kind === 'straight' ? 'straight line add up to 180°' : 'right angle add up to 90°'}, so ${e} + ${known} = ${total}.`;
    } else {
      const opposite = kind === 'crossing-opposite';
      const labels: (string | null)[] = [deg(known), null, null, null];
      labels[opposite ? 2 : 1] = e;
      // Drawn to scale: the lines cross at the known angle.
      figure = crossing(known, r.int(0, 179 - known), labels);
      lead = 'Two straight lines cross.';
      why = opposite ? `The angle marked ${e} is opposite the ${known}° angle, and opposite angles are equal, so ${e} = ${known}.` : `The angle marked ${e} is next to the ${known}° angle along a line, so ${e} + ${known} = 180.`;
    }
    return { kind, k, x, c, angle, known, expression: e, figure, lead, why, hint: 'First decide how the two angles are related: equal, adding up to 90°, or adding up to 180°.' };
  }
}
