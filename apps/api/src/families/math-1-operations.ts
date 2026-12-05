/**
 * Grade 1 operations (1.OA.A.2, B.3, B.4, C.5, D.8 and 1.NBT.C.6): adding
 * three numbers, adding in any order and making a ten first, subtraction as
 * a missing addend, counting on and back, the unknown in any place, and
 * subtracting tens. Numbers stay within 20, and tens within 90, as the
 * standards say.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { nearby } from './prek.js';

const base = { version: 1, gradeLevel: '1', subject: 'math' as const, dok: 1 as const, difficultyTier: 'easy' as const };
const C = (code: string) => `CCSS.MATH.CONTENT.1.${code}`;
const NAMES = ['Ana', 'Ben', 'Mia', 'Leo', 'Sam', 'Zoe', 'Max', 'Eva', 'Kai', 'Ivy', 'Noah', 'Lily'];
const THINGS = [
  { one: 'bead', many: 'beads' },
  { one: 'sticker', many: 'stickers' },
  { one: 'shell', many: 'shells' },
  { one: 'block', many: 'blocks' },
  { one: 'marble', many: 'marbles' },
  { one: 'stamp', many: 'stamps' },
];
// One syllable each, which keeps the stories easy to read.
const COLORS = ['red', 'blue', 'green', 'pink', 'black', 'white'];
const of = (n: number, t: { one: string; many: string }, color = '') => `${n} ${color ? `${color} ` : ''}${n === 1 ? t.one : t.many}`;
const tens = (n: number) => `${n} ${n === 1 ? 'ten' : 'tens'}`;
const run = (from: number, to: number) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => (to >= from ? from + i : from - i));

/** Three wrong numbers: the likely mistakes first, then numbers near the answer. */
function wrongs(r: Rng, answer: number, mistakes: number[], lo: number, hi: number): [string, string, string] {
  const out: number[] = [];
  for (const x of [...mistakes, ...nearby(r, answer, lo, hi)]) if (x !== answer && x >= lo && x <= hi && !out.includes(x)) out.push(x);
  return out.slice(0, 3).map(String) as [string, string, string];
}

/** Three numbers from 1 to 9 whose sum is at most 20. */
function threeAddends(r: Rng): [number, number, number] {
  const a = r.int(1, 9);
  const b = r.int(1, 9);
  return [a, b, r.int(1, Math.min(9, 20 - a - b))];
}

export const gradeOneOperationFamilies: ItemFamily[] = [
  {
    ...base,
    skillId: 'math-1-add-three',
    id: 'math-1-add-three.story',
    standards: [C('OA.A.2')],
    tags: ['addition', 'word-problems'],
    generate(r): FamilyItem {
      const [a, b, c] = threeAddends(r);
      const sum = a + b + c;
      const [c1, c2, c3] = r.shuffle(COLORS).slice(0, 3) as [string, string, string];
      const t = r.pick(THINGS);
      const name = r.pick(NAMES);
      return {
        type: 'multiple_choice',
        prompt: `${name} has ${of(a, t, c1)}, ${of(b, t, c2)} and ${of(c, t, c3)}. How many ${t.many} does ${name} have in all?`,
        correct: String(sum),
        wrong: wrongs(r, sum, [a + b, b + c, a + c], 1, 27),
        explanation: `${a} + ${b} + ${c} = ${sum}. Add two first, then the third: ${a} + ${b} = ${a + b}, and ${a + b} + ${c} = ${sum}.`,
        hint: 'Add two of the numbers first. Then add the third one.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-add-three',
    id: 'math-1-add-three.which-equation',
    standards: [C('OA.A.2')],
    tags: ['addition', 'word-problems', 'equations'],
    dok: 2,
    generate(r): FamilyItem {
      const [a, b, c] = threeAddends(r);
      const name = r.pick(NAMES);
      const t = r.pick(THINGS);
      return {
        type: 'multiple_choice',
        prompt: `${name} finds ${of(a, t)}, then ${b} more, then ${c} more. Which equation shows how many ${t.many} ${name} finds in all?`,
        correct: `${a} + ${b} + ${c} = ?`,
        // Leaving a group out, taking one away, or adding one twice.
        wrong: [
          ...new Set([`${a} + ${b} = ?`, `${b} + ${c} = ?`, `${a} + ${c} = ?`, ...(a + b >= c ? [`${a} + ${b} − ${c} = ?`] : []), ...(a >= b ? [`${a} − ${b} + ${c} = ?`] : []), `${a} + ${b} + ${c} + ${c} = ?`]),
        ].slice(0, 3) as [string, string, string],
        explanation: `${name} finds three groups: ${a}, ${b} and ${c}. Adding all three gives ${a} + ${b} + ${c} = ?, and ? is ${a + b + c}.`,
        hint: 'How many groups are there? The equation adds every one of them.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-add-properties',
    id: 'math-1-add-properties.turn-around',
    standards: [C('OA.B.3')],
    tags: ['addition', 'properties'],
    generate(r): FamilyItem {
      const a = r.int(2, 12);
      const b = r.int(1, Math.min(9, 20 - a));
      const sum = a + b;
      return {
        type: 'multiple_choice',
        prompt: `${a} + ${b} = ${sum}. What is ${b} + ${a}?`,
        correct: String(sum),
        wrong: wrongs(r, sum, [sum + 1, Math.abs(a - b), sum - 1], 0, 25),
        explanation: `Adding in another order gives the same sum: ${b} + ${a} = ${sum}, just as ${a} + ${b} = ${sum}.`,
        hint: 'Does changing the order of the numbers change the sum?',
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-add-properties',
    id: 'math-1-add-properties.make-ten-first',
    standards: [C('OA.B.3')],
    tags: ['addition', 'properties', 'make-ten'],
    dok: 2,
    generate(r): FamilyItem {
      const p = r.int(1, 9);
      const q = 10 - p;
      const x = r.int(1, 9);
      const sum = x + 10;
      const order = r.int(0, 2);
      const terms = order === 0 ? [x, p, q] : order === 1 ? [p, q, x] : [p, x, q];
      const expr = terms.join(' + ');
      const correct = order === 0 ? `${x} + 10` : `10 + ${x}`;
      const candidates = [`${x} + ${p}`, `${x + p} + 10`, `10 + ${q === x ? q + 1 : q}`, `${p} + ${q}`, `${x} + ${q}`];
      const value = (e: string) => e.split(' + ').reduce((s, n) => s + Number(n), 0);
      const wrong = r.shuffle([...new Set(candidates)].filter((e) => e !== correct && value(e) !== sum)).slice(0, 3);
      return {
        type: 'multiple_choice',
        prompt: `Which is the same as ${expr}?`,
        correct,
        wrong: wrong as [string, string, string],
        explanation: `${p} + ${q} = 10, so add those first: ${expr} = ${correct} = ${sum}.`,
        hint: 'Find two numbers that make 10. Add them first.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-subtract-think-add',
    id: 'math-1-subtract-think-add.missing-addend',
    standards: [C('OA.B.4')],
    tags: ['subtraction', 'addition'],
    generate(r): FamilyItem {
      const whole = r.int(5, 20);
      const part = r.int(1, whole - 1);
      const rest = whole - part;
      return {
        type: 'multiple_choice',
        prompt: `Think addition to find ${whole} − ${part}. What number makes ${part} + ? = ${whole} true?`,
        correct: String(rest),
        wrong: wrongs(r, rest, [whole + part, whole, part], 0, 40),
        explanation: `${part} + ${rest} = ${whole}, so ${whole} − ${part} = ${rest}.`,
        hint: `Start at ${part} and count up to ${whole}.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-subtract-think-add',
    id: 'math-1-subtract-think-add.which-fact',
    standards: [C('OA.B.4')],
    tags: ['subtraction', 'addition', 'facts'],
    dok: 2,
    generate(r): FamilyItem {
      const whole = r.int(6, 20);
      const part = r.int(2, whole - 2);
      const rest = whole - part;
      const correct = r.int(0, 1) === 0 ? `${part} + ${rest} = ${whole}` : `${rest} + ${part} = ${whole}`;
      return {
        type: 'multiple_choice',
        prompt: `Which addition fact helps you find ${whole} − ${part}?`,
        correct,
        // True facts that don't help: they don't make the number being subtracted from.
        wrong: [
          ...new Set([`${whole} + ${part} = ${whole + part}`, `${part} + ${rest + 1} = ${whole + 1}`, `${rest} + ${rest} = ${2 * rest}`, `${part} + ${part} = ${2 * part}`, `${part} + ${rest + 2} = ${whole + 2}`]),
        ]
          .filter((f) => !f.endsWith(`= ${whole}`))
          .slice(0, 3) as [string, string, string],
        explanation: `${part} + ${rest} = ${whole}, so ${whole} − ${part} = ${rest}. The fact you need adds ${part} to make ${whole}.`,
        hint: `Look for a fact that adds ${part} and makes ${whole}.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-count-on',
    id: 'math-1-count-on.count-on',
    standards: [C('OA.C.5')],
    tags: ['addition', 'counting-on'],
    generate(r): FamilyItem {
      const k = r.int(1, 4);
      const start = r.int(3, 20 - k);
      const end = start + k;
      return {
        type: 'multiple_choice',
        prompt: `Count on to add ${start} + ${k}. Start at ${start}. What number do you stop on?`,
        correct: String(end),
        wrong: wrongs(r, end, [end - 1, end + 1, start + 2 * k], 1, 25),
        explanation: `Start at ${start} and count on ${k}: ${run(start + 1, end).join(', ')}. You stop on ${end}, so ${start} + ${k} = ${end}.`,
        hint: `Say ${start}, then count one more number for each one you add.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-count-on',
    id: 'math-1-count-on.count-back',
    standards: [C('OA.C.5')],
    tags: ['subtraction', 'counting-back'],
    generate(r): FamilyItem {
      const k = r.int(1, 4);
      const start = r.int(k + 2, 20);
      const end = start - k;
      return {
        type: 'multiple_choice',
        prompt: `Count back to subtract ${start} − ${k}. Start at ${start}. What number do you stop on?`,
        correct: String(end),
        wrong: wrongs(r, end, [end + 1, end - 1, start + k], 0, 25),
        explanation: `Start at ${start} and count back ${k}: ${run(start - 1, end).join(', ')}. You stop on ${end}, so ${start} − ${k} = ${end}.`,
        hint: `Say ${start}, then count back one number for each one you take away.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-count-on',
    id: 'math-1-count-on.which-count',
    standards: [C('OA.C.5')],
    tags: ['addition', 'counting-on'],
    dok: 2,
    generate(r): FamilyItem {
      const k = r.int(2, 4);
      const start = r.int(k + 1, 20 - 2 * k);
      const name = r.pick(NAMES);
      return {
        type: 'multiple_choice',
        prompt: `${name} counts on to add ${start} + ${k}. Which numbers does ${name} say after ${start}?`,
        correct: run(start + 1, start + k).join(', '),
        wrong: [run(start, start + k - 1).join(', '), run(start - 1, start - k).join(', '), Array.from({ length: k }, (_, i) => start + 2 * (i + 1)).join(', ')],
        explanation: `Counting on ${k} from ${start} means saying the next ${k} numbers: ${run(start + 1, start + k).join(', ')}. So ${start} + ${k} = ${start + k}.`,
        hint: `Don't say ${start} again. Say the next number, and keep going.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-find-unknown',
    id: 'math-1-find-unknown.addition',
    standards: [C('OA.D.8')],
    tags: ['addition', 'equations', 'unknowns'],
    generate(r): FamilyItem {
      const a = r.int(0, 12);
      const b = r.int(0, 20 - a);
      const c = a + b;
      const form = r.int(0, 4);
      const [prompt, answer] =
        form === 0 ? [`${a} + ? = ${c}`, b] : form === 1 ? [`? + ${b} = ${c}`, a] : form === 2 ? [`${c} = ${a} + ?`, b] : form === 3 ? [`${c} = ? + ${b}`, a] : [`${a} + ${b} = ?`, c];
      return {
        type: 'fill_blank',
        prompt,
        answer,
        explanation: `${a} + ${b} = ${c}, so the missing number is ${answer}.`,
        hint: form === 4 ? 'Start at the bigger number and count on.' : 'Which number added to the other one makes the total?',
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-find-unknown',
    id: 'math-1-find-unknown.subtraction',
    standards: [C('OA.D.8')],
    tags: ['subtraction', 'equations', 'unknowns'],
    generate(r): FamilyItem {
      const c = r.int(2, 20);
      const a = r.int(0, c);
      const b = c - a;
      const form = r.int(0, 4);
      const [prompt, answer] =
        form === 0 ? [`${c} − ${a} = ?`, b] : form === 1 ? [`${c} − ? = ${b}`, a] : form === 2 ? [`? − ${a} = ${b}`, c] : form === 3 ? [`${b} = ${c} − ?`, a] : [`${b} = ? − ${a}`, c];
      return {
        type: 'fill_blank',
        prompt,
        answer,
        explanation: `${c} − ${a} = ${b}, so the missing number is ${answer}.`,
        hint: form === 2 || form === 4 ? 'Think addition: which number do you get by putting the two numbers together?' : 'Think addition: what goes with the smaller number to make the bigger one?',
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-subtract-tens',
    id: 'math-1-subtract-tens.equation',
    standards: [C('NBT.C.6')],
    tags: ['subtraction', 'place-value', 'tens'],
    generate(r): FamilyItem {
      const a = r.int(1, 9);
      const b = r.int(1, a);
      const diff = (a - b) * 10;
      // Either the difference is missing, or the tens taken away.
      const missingPart = r.int(0, 1) === 1;
      const answer = missingPart ? b * 10 : diff;
      return {
        type: 'multiple_choice',
        prompt: missingPart ? `${a * 10} − ? = ${diff}` : `${a * 10} − ${b * 10} = ?`,
        correct: String(answer),
        wrong: wrongs(r, answer, missingPart ? [b, a * 10 + diff, answer + 10] : [a - b, (a + b) * 10, diff + 10], 0, 100),
        explanation: `${a * 10} − ${b * 10} = ${diff}. ${tens(a)} take away ${tens(b)} leaves ${tens(a - b)}, which is ${diff}.`,
        hint: missingPart ? `Think of ${a * 10} as ${tens(a)} and ${diff} as ${tens(a - b)}.` : `Think of ${a * 10} as ${tens(a)} and ${b * 10} as ${tens(b)}.`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-subtract-tens',
    id: 'math-1-subtract-tens.tens',
    standards: [C('NBT.C.6')],
    tags: ['subtraction', 'place-value', 'tens'],
    generate(r): FamilyItem {
      const a = r.int(1, 9);
      const b = r.int(1, a);
      const left = a - b;
      return {
        type: 'multiple_choice',
        prompt: `${tens(a)} take away ${tens(b)} is how many tens? ${a * 10} − ${b * 10} = ? tens`,
        correct: String(left),
        wrong: wrongs(r, left, [left * 10 === left ? left + 1 : left * 10, a + b], 0, 90),
        explanation: `${tens(a)} − ${tens(b)} = ${tens(left)}, so ${a * 10} − ${b * 10} = ${left * 10}.`,
        hint: 'Count the tens only, like counting ones.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-1-subtract-tens',
    id: 'math-1-subtract-tens.which-fact',
    standards: [C('NBT.C.6')],
    tags: ['subtraction', 'addition', 'tens'],
    dok: 2,
    generate(r): FamilyItem {
      const a = r.int(2, 9);
      const b = r.int(1, a - 1);
      const [A, B, D] = [a * 10, b * 10, (a - b) * 10];
      const correct = r.int(0, 1) === 0 ? `${B} + ${D} = ${A}` : `${D} + ${B} = ${A}`;
      // True facts that don't help: none of them makes the number being subtracted from.
      const pool = [`${B} + ${D + 10} = ${A + 10}`, `${B} + ${B} = ${2 * B}`, `${D} + ${D} = ${2 * D}`, `${B} + 10 = ${B + 10}`, `${A} + 10 = ${A + 10}`, `${B} + ${D + 20} = ${A + 20}`, `${A} + ${A} = ${2 * A}`, `${A} + ${B} = ${A + B}`];
      const wrong = r.shuffle([...new Set(pool)].filter((f) => !f.endsWith(`= ${A}`) && Number(f.split(' = ')[1]) <= 100)).slice(0, 3);
      return {
        type: 'multiple_choice',
        prompt: `Which addition fact helps you find ${A} − ${B}?`,
        correct,
        wrong: wrong as [string, string, string],
        explanation: `${B} + ${D} = ${A}, so ${A} − ${B} = ${D}.`,
        hint: `Look for a fact that adds ${B} and makes ${A}.`,
      };
    },
  },
];
