/**
 * Grade 5 multiplying a fraction by a whole number, and areas with fraction
 * sides, built to the item specs in content/specs/math/5/NF.md:
 * math-5-fractions-multiply, CCSS 5.NF.B.4. The skill's stored questions
 * multiply two fractions; these add what a/b × q means (5.NF.B.4.A) and the
 * area of a rectangle with fraction sides (5.NF.B.4.B). Wrong options come
 * from the misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { type Frac, distinct, gcd, show } from './math-5-fractions.js';

const NF4 = 'CCSS.MATH.CONTENT.5.NF.B.4';

const multiply = { version: 1, skillId: 'math-5-fractions-multiply', subject: 'math' as const, gradeLevel: '5', standards: [NF4] };

const NAMES = ['Ava', 'Leo', 'Maya', 'Omar', 'Priya', 'Sam', 'Zoe', 'Kai', 'Lena', 'Jamal', 'Mei', 'Diego'];

/** "an 8-foot board", "a 12-foot board". */
const article = (n: number) => (/^(8|11|18)/.test(String(n)) ? 'an' : 'a');

/** A proper fraction in simplest form with a denominator from the list. */
function properFraction(r: Rng, denominators: number[]): Frac {
  for (;;) {
    const d = r.pick(denominators);
    const n = r.int(1, d - 1);
    if (gcd(n, d) === 1) return [n, d];
  }
}

/** "1/2 square unit", "1 square unit", "1 1/2 square units". */
function area(f: Frac, one: string, many: string): string {
  const [n, d] = f;
  return `${show(f)} ${n <= d ? one : many}`;
}

/** The product written out, then simplified when it simplifies: "6/12 = 1/2". */
const product = ([n, d]: Frac) => (show([n, d]) === `${n}/${d}` ? `${n}/${d}` : `${n}/${d} = ${show([n, d])}`);

/** Three of the wrong values, chosen at random, all different from the right one and from each other. */
function threeWrong(r: Rng, right: Frac, pool: Frac[]): Frac[] | null {
  const wrong = r.shuffle(pool.filter((f) => f[0] > 0)).slice(0, 3);
  return wrong.length === 3 && distinct([right, ...wrong]) ? wrong : null;
}

const SPLITS: { text: (name: string, q: number, b: number, a: number) => string }[] = [
  { text: (name, q, b, a) => `${name} cuts ${article(q)} ${q}-foot board into ${b} equal pieces and keeps ${a} of them. Which expression gives the number of feet ${name} keeps?` },
  { text: (name, q, b, a) => `${name} pours ${q} liters of juice equally into ${b} jugs. ${name} takes ${a} of the jugs to a picnic. Which expression gives the liters of juice ${name} takes?` },
  { text: (name, q, b, a) => `A ${q}-mile trail is marked in ${b} equal parts. ${name} walks ${a} of the parts. Which expression gives the number of miles ${name} walks?` },
  { text: (name, q, b, a) => `${name} splits ${q} pounds of clay into ${b} equal lumps and uses ${a} of the lumps. Which expression gives the pounds of clay ${name} uses?` },
];

const RECTANGLES: { thing: string; unit: string; square: [string, string] }[] = [
  { thing: 'A garden bed', unit: 'meter', square: ['square meter', 'square meters'] },
  { thing: 'A rug', unit: 'yard', square: ['square yard', 'square yards'] },
  { thing: 'A poster', unit: 'meter', square: ['square meter', 'square meters'] },
  { thing: 'A floor tile', unit: 'foot', square: ['square foot', 'square feet'] },
  { thing: 'A sheet of paper', unit: 'foot', square: ['square foot', 'square feet'] },
  { thing: 'A patch of lawn', unit: 'yard', square: ['square yard', 'square yards'] },
];

export const fractionAreaFamilies: ItemFamily[] = [
  {
    ...multiply,
    id: 'math-5-fractions-multiply.fraction-times-whole',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['fractions', 'multiply'],
    generate(r): FamilyItem {
      for (;;) {
        const [a, b] = properFraction(r, [2, 3, 4, 5, 6, 8, 10, 12]);
        const q = r.int(2, 12);
        const right: Frac = [a * q, b];
        // Multiplying the top and the bottom by q, dividing by q, writing q in front as a mixed number,
        // turning the fraction over, and adding q to the numerator.
        const wrong = threeWrong(r, right, [[a, b], [a, b * q], [q * b + a, b], [b * q, a], [a + q, b]]);
        if (!wrong) continue;
        const fractionFirst = r.int(0, 1) === 0;
        return {
          type: 'multiple_choice',
          prompt: fractionFirst ? `${a}/${b} × ${q} = ?` : `${q} × ${a}/${b} = ?`,
          correct: show(right),
          wrong: wrong.map(show) as [string, string, string],
          explanation: `${fractionFirst ? '' : `${q} × ${a}/${b} is the same as ${a}/${b} × ${q}. `}${a}/${b} × ${q} means: split ${q} into ${b} equal parts and take ${a} of them. That is ${a} × ${q} ÷ ${b}, and ${a} × ${q} = ${a * q}. So ${a}/${b} × ${q} = ${product(right)}.`,
          hint: `Multiply the whole number by the numerator. Then divide by the denominator.`,
        };
      }
    },
  },
  {
    ...multiply,
    id: 'math-5-fractions-multiply.split-and-take',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'multiply', 'word-problem'],
    generate(r): FamilyItem {
      for (;;) {
        const b = r.int(3, 10);
        const a = r.int(2, b - 1);
        const q = r.int(2, 12);
        if (gcd(a, b) !== 1 || q === b || q === a) continue;
        const choices: [string, Frac][] = [
          [`${b}/${a} × ${q}`, [b * q, a]],
          [`1/${b} × ${q}`, [q, b]],
          [`${a}/${b} + ${q}`, [q * b + a, b]],
          [`${a}/${q} × ${b}`, [a * b, q]],
        ];
        const wrong = r.shuffle(choices).slice(0, 3);
        if (!distinct([[a * q, b], ...wrong.map(([, v]) => v)])) continue;
        const story = r.pick(SPLITS);
        const name = r.pick(NAMES);
        return {
          type: 'multiple_choice',
          prompt: story.text(name, q, b, a),
          correct: `${a}/${b} × ${q}`,
          wrong: wrong.map(([t]) => t) as [string, string, string],
          explanation: `Each of the ${b} equal parts is 1/${b} of ${q}, and ${name} takes ${a} of those parts. That is ${a}/${b} of ${q}, or ${a}/${b} × ${q}, which is ${a} × ${q} ÷ ${b}.`,
          hint: `What fraction of the whole is one part? How many parts are taken?`,
        };
      }
    },
  },
  {
    ...multiply,
    id: 'math-5-fractions-multiply.area-tiles',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['fractions', 'multiply', 'area'],
    generate(r): FamilyItem {
      for (;;) {
        const d = r.int(2, 6);
        const [a, c] = [r.int(1, d), r.int(1, d)];
        if (a === d && c === d) continue;
        const shaded = a * c;
        const right: Frac = [shaded, d * d];
        // Squares over one row, the two sides added, the perimeter, the count of squares, and shaded to unshaded.
        const pool: Frac[] = [[shaded, d], [a + c, d], [2 * (a + c), d], [shaded, 1], [shaded, d * d - shaded]];
        const wrong = threeWrong(r, right, pool);
        if (!wrong) continue;
        // The shaded rectangle sits in the bottom left corner.
        const parts = Array.from({ length: d * d }, (_, i) => (i % d < a && Math.floor(i / d) >= d - c ? 0 : 1));
        return {
          type: 'multiple_choice',
          prompt: 'Each side of the big square is 1 unit long. What is the area of the shaded rectangle?',
          correct: area(right, 'square unit', 'square units'),
          wrong: wrong.map((f) => area(f, 'square unit', 'square units')) as [string, string, string],
          explanation: `The big square is split into ${d} rows of ${d}, so ${d * d} small squares fill 1 square unit, and each one is 1/${d * d} square unit. The shaded rectangle covers ${a} × ${c} = ${shaded} of them, so its area is ${product(right)} square unit. Multiplying its sides gives the same: it is ${a}/${d} unit by ${c}/${d} unit, and ${a}/${d} × ${c}/${d} = ${shaded}/${d * d}.`,
          hint: 'How many small squares fill the big square? How many of them are shaded?',
          figure: {
            kind: 'partition',
            shapes: [{ cols: d, rows: d, parts, shaded: 0 }],
            description: `A big square split into ${d} rows of ${d} small squares, in 2 parts of ${shaded} and ${d * d - shaded} squares. The part of ${shaded} squares, ${a} ${a === 1 ? 'square' : 'squares'} long and ${c} ${c === 1 ? 'square' : 'squares'} tall, is shaded.`,
          },
        };
      }
    },
  },
  {
    ...multiply,
    id: 'math-5-fractions-multiply.area-multiply',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['fractions', 'multiply', 'area'],
    generate(r): FamilyItem {
      for (;;) {
        const [a, b] = properFraction(r, [2, 3, 4, 5, 6, 8, 10]);
        const [c, d] = properFraction(r, [2, 3, 4, 5, 6, 8, 10]);
        const right: Frac = [a * c, b * d];
        // The sum of the sides, the perimeter, numerators multiplied over denominators added, and one side divided by the other.
        const wrong = threeWrong(r, right, [[a * d + c * b, b * d], [2 * (a * d + c * b), b * d], [a * c, b + d], [a * d, b * c]]);
        if (!wrong) continue;
        const shape = r.pick(RECTANGLES);
        const [one, many] = shape.square;
        return {
          type: 'multiple_choice',
          prompt: `${shape.thing} is ${a}/${b} ${shape.unit} long and ${c}/${d} ${shape.unit} wide. What is its area?`,
          correct: area(right, one, many),
          wrong: wrong.map((f) => area(f, one, many)) as [string, string, string],
          explanation: `The area of a rectangle is its length times its width. Multiply the numerators and the denominators: ${a}/${b} × ${c}/${d} = ${product(right)} ${one}.`,
          hint: 'The area of a rectangle is length × width.',
        };
      }
    },
  },
];
