/**
 * math-4-angles-add: CCSS 4.MD.C.7, built to the item spec in
 * content/specs/math/4/MD.md. An angle split into parts that share rays, sent
 * as a figure and drawn to scale by the browser: the parts add up to the
 * whole. Wrong options come from the misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { AngleFigure } from './figures.js';
import type { Rng } from './rng.js';

const C7 = 'CCSS.MATH.CONTENT.4.MD.C.7';

const common = {
  version: 1,
  skillId: 'math-4-angles-add',
  subject: 'math' as const,
  gradeLevel: '4',
  standards: [C7],
};

// Every part is at least this wide, so its label has room on the drawing.
const MIN_PART = 25;
const QUESTION = 'What is the measure of the angle marked with a question mark?';

const deg = (n: number) => `${n}°`;
/** A multiple of 5 from lo to hi. */
const five = (r: Rng, lo: number, hi: number) => 5 * r.int(Math.ceil(lo / 5), Math.floor(hi / 5));
/** Where the first ray points: usually flat, sometimes turned, never past 180 at the far side. */
const start = (r: Rng, total: number) => (r.int(0, 2) === 0 ? 0 : five(r, 0, Math.min(60, 180 - total)));

/** A whole angle: a right angle, a straight angle or another size, wide enough for `parts` parts. */
const wholeAngle = (r: Rng, parts: number) => r.pick([90, 180, five(r, MIN_PART * parts + 10, 175)]);

function figure(s: number, sizes: number[], labels: string[], whole: string, description: string): AngleFigure {
  const rays = sizes.reduce((acc, size) => [...acc, acc.at(-1)! + size], [s]);
  return {
    kind: 'angle',
    rays,
    arcs: [...sizes.map((_, i) => ({ from: i, to: i + 1, label: labels[i]! })), { from: 0, to: sizes.length, label: whole }],
    description,
  };
}

const TURNERS = ['A skater', 'A dancer', 'A robot', 'A spinning top'];

export const angleFamilies: ItemFamily[] = [
  {
    ...common,
    id: 'math-4-angles-add.whole',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['angles', 'addition'],
    generate(r): FamilyItem {
      const a = five(r, MIN_PART, 120);
      const b = five(r, MIN_PART, 180 - a);
      return {
        type: 'fill_blank',
        prompt: QUESTION,
        figure: figure(start(r, a + b), [a, b], [deg(a), deg(b)], '?', `An angle split into two angles that share a ray. They measure ${deg(a)} and ${deg(b)}. The whole angle is marked with a question mark.`),
        answer: a + b,
        explanation: `The two angles together make the whole angle, so add them: ${a}° + ${b}° = ${a + b}°.`,
        hint: 'The whole angle is made of the two smaller angles.',
      };
    },
  },
  {
    ...common,
    id: 'math-4-angles-add.part',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['angles', 'subtraction'],
    generate(r): FamilyItem {
      if (r.int(0, 2) > 0) {
        const whole = wholeAngle(r, 2);
        const a = five(r, MIN_PART, whole - MIN_PART);
        const u = whole - a;
        return {
          type: 'fill_blank',
          prompt: QUESTION,
          figure: figure(start(r, whole), [a, u], [deg(a), '?'], deg(whole), `An angle of ${deg(whole)} split into two angles that share a ray. One measures ${deg(a)}, and the other is marked with a question mark.`),
          answer: u,
          explanation: `The two parts add up to the whole: ${a}° + ? = ${whole}°. So ? = ${whole}° − ${a}° = ${u}°.`,
          hint: 'The two parts together make the whole angle.',
        };
      }
      const whole = wholeAngle(r, 3);
      const a = five(r, MIN_PART, whole - 2 * MIN_PART);
      const c = five(r, MIN_PART, whole - a - MIN_PART);
      const u = whole - a - c;
      return {
        type: 'fill_blank',
        prompt: QUESTION,
        figure: figure(start(r, whole), [a, u, c], [deg(a), '?', deg(c)], deg(whole), `An angle of ${deg(whole)} split into three angles. In order, they measure ${deg(a)}, a question mark, and ${deg(c)}.`),
        answer: u,
        explanation: `The three parts add up to the whole: ${a}° + ? + ${c}° = ${whole}°. So ? = ${whole}° − ${a}° − ${c}° = ${u}°.`,
        hint: 'The three parts together make the whole angle.',
      };
    },
  },
  {
    ...common,
    id: 'math-4-angles-add.equation',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['angles', 'equation'],
    generate(r): FamilyItem {
      const whole = wholeAngle(r, 2);
      const a = five(r, MIN_PART, whole - MIN_PART);
      const u = whole - a;
      const correct = r.pick([`${a} + x = ${whole}`, `x + ${a} = ${whole}`, `${whole} − ${a} = x`]);
      // Adding the part to the whole, or putting the whole where a part goes.
      const wrong = r.shuffle([`${a} + ${whole} = x`, `x − ${a} = ${whole}`, `x + ${whole} = ${a}`, `${a} − x = ${whole}`]).slice(0, 3);
      return {
        type: 'multiple_choice',
        prompt: 'Which equation can you use to find x?',
        figure: figure(start(r, whole), [a, u], [deg(a), 'x'], deg(whole), `An angle of ${deg(whole)} split into two angles that share a ray. One measures ${deg(a)}, and the other is marked x.`),
        correct,
        wrong: wrong as [string, string, string],
        explanation: `The two angles make up the ${whole}° angle, so ${a} + x = ${whole}. That means x = ${whole} − ${a} = ${u}.`,
        hint: 'The two parts together make the whole angle.',
      };
    },
  },
  {
    ...common,
    id: 'math-4-angles-add.turns',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['angles', 'word-problem'],
    generate(r): FamilyItem {
      // Drawn as the angle turned, within a half turn like the other families.
      if (r.int(0, 1) === 0) {
        const who = r.pick(TURNERS);
        const a = five(r, 30, 120);
        const b = five(r, MIN_PART, 180 - a);
        return {
          type: 'fill_blank',
          prompt: `${who} turns ${a}° and then ${b}° more in the same direction. How many degrees does ${who.replace(/^A /, 'the ')} turn in all?`,
          figure: figure(start(r, a + b), [a, b], [deg(a), deg(b)], '?', `Two turns that share a ray: ${deg(a)} and then ${deg(b)}. The whole turn is marked with a question mark.`),
          answer: a + b,
          explanation: `Turns in the same direction add up: ${a}° + ${b}° = ${a + b}°.`,
          hint: 'Do the two turns add to or take away from each other?',
        };
      }
      const total = five(r, 90, 180);
      const done = five(r, MIN_PART, total - MIN_PART);
      return {
        type: 'fill_blank',
        prompt: `A sprinkler turns ${total}° in all. It has turned ${done}° so far. How many more degrees will it turn?`,
        figure: figure(start(r, total), [done, total - done], [deg(done), '?'], deg(total), `A turn of ${deg(total)} in all. The part done so far is ${deg(done)}, and the part left is marked with a question mark.`),
        answer: total - done,
        explanation: `The turn so far and the turn left make the whole turn: ${done}° + ? = ${total}°. So ? = ${total}° − ${done}° = ${total - done}°.`,
        hint: 'The turn so far and the turn left together make the whole turn.',
      };
    },
  },
];
