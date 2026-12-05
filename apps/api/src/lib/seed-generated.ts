/**
 * Programmatically generated questions, layered on top of the hand-written
 * ones in content/items/. Every answer here is computed, not typed by hand —
 * the point of generating at this volume is that correctness comes from the
 * arithmetic the code actually does, not from manual double-checking of
 * hundreds of individual facts. seed.ts skips any generated question whose
 * prompt or id is already in the bank, and db:verify compares the skipped
 * ones against content/generated-skips.tsv, so this file does not need to
 * know what already exists elsewhere.
 */
import { mc, tf, ms } from './seed-helpers.js';

type Difficulty = 'easy' | 'medium' | 'hard';

// ── Shared numeric-question helpers ───────────────────────────────────────

/** Deterministic, non-random distractor values near `correct`. */
function distractorsFor(correct: number, howMany: number, minValue = 0): number[] {
  const out: number[] = [];
  const used = new Set([correct]);
  const deltas = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 10, -10, 11, -11, 20, -20];
  for (const d of deltas) {
    if (out.length >= howMany) break;
    const v = correct + d;
    if (v >= minValue && !used.has(v)) {
      used.add(v);
      out.push(v);
    }
  }
  let extra = 1;
  while (out.length < howMany) {
    const v = correct + 30 + extra;
    extra++;
    if (!used.has(v)) {
      used.add(v);
      out.push(v);
    }
  }
  return out.slice(0, howMany);
}

/** Deterministically places `correct` among 3 distractors without randomness. */
function arrangeFour(correct: string, wrongs: string[], seedIdx: number): { options: [string, string, string, string]; correctIndex: number } {
  const correctIndex = seedIdx % 4;
  const options: string[] = [];
  let w = 0;
  for (let i = 0; i < 4; i++) {
    options.push(i === correctIndex ? correct : wrongs[w++]!);
  }
  return { options: options as [string, string, string, string], correctIndex };
}

function mcNumeric(
  skillId: string,
  subject: string,
  gradeLevel: string,
  prompt: string,
  correctValue: number,
  explanation: string,
  difficulty: Difficulty,
  tags: string[],
  seedIdx: number,
  minDistractor = 0
) {
  const wrongs = distractorsFor(correctValue, 3, minDistractor).map(String);
  const { options, correctIndex } = arrangeFour(String(correctValue), wrongs, seedIdx);
  return mc(skillId, subject, gradeLevel, prompt, options, correctIndex, explanation, difficulty, tags);
}

function mcChoice(
  skillId: string,
  subject: string,
  gradeLevel: string,
  prompt: string,
  correctText: string,
  wrongTexts: string[],
  explanation: string,
  difficulty: Difficulty,
  tags: string[],
  seedIdx: number
) {
  const { options, correctIndex } = arrangeFour(correctText, wrongTexts, seedIdx);
  return mc(skillId, subject, gradeLevel, prompt, options, correctIndex, explanation, difficulty, tags);
}

/** Fraction-text distractors guaranteed unique from each other and the correct value. */
function fractionDistractors(correctNum: number, correctDen: number, candidates: [number, number][]): string[] {
  const seen = new Set([`${correctNum}/${correctDen}`]);
  const picked: string[] = [];
  for (const [n, d] of candidates) {
    const text = `${n}/${d}`;
    if (seen.has(text)) continue;
    seen.add(text);
    picked.push(text);
    if (picked.length >= 3) break;
  }
  let bump = 1;
  while (picked.length < 3) {
    const text = `${correctNum + bump}/${correctDen}`;
    if (!seen.has(text)) {
      seen.add(text);
      picked.push(text);
    }
    bump++;
  }
  return picked;
}

// Pictures to count in rows of five, like a five-frame; the session page shows each row on its own line.
const rowsOfFive = (e: string, n: number) => Array.from({ length: Math.ceil(n / 5) }, (_, r) => e.repeat(Math.min(5, n - r * 5))).join(' ');

// The CCSS limits each grade's fractions to these denominators (the 3.NF and 4.NF domain notes).
const GRADE_3_DENOMINATORS = [2, 3, 4, 6, 8];
const GRADE_4_DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12, 100];

/** Deterministically picks n items from pool, excluding `exclude`, rotating by offset. */
function distractorsExclWords<T extends { word: string }>(pool: T[], exclude: T, n: number, offset: number): string[] {
  const filtered = pool.filter((x) => x !== exclude).map((x) => x.word);
  const result: string[] = [];
  for (let i = 0; i < n; i++) result.push(filtered[(offset + i) % filtered.length]!);
  return result;
}

const out: ReturnType<typeof mc>[] = [];

// ═══════════════════════════════════════════════════════════════════════
// GRADE K
//
// Kindergarten's own concept pools are small (10 or 20 for counting, 5 for
// addition/subtraction, 6-7 shape names, ~10 positional words) — nowhere
// near 2000/subject, the same combinatorial-limit finding established for
// the non-math subjects earlier this session, just more pronounced here.
// This builds genuinely exhaustive coverage of what IS there rather than
// padding: every fact in range, several question angles per fact, no
// repeats.
// ═══════════════════════════════════════════════════════════════════════

// math-K-count-to-10: after/before, missing-in-sequence, visual counting
{
  let i = 0;
  for (let n = 1; n <= 9; n++) {
    out.push(mcNumeric('math-K-count-to-10', 'math', 'K', `What number comes after ${n}?`, n + 1, `The number after ${n} is ${n + 1}.`, 'easy', ['counting', 'sequence'], i, 1));
    i++;
  }
  for (let n = 2; n <= 10; n++) {
    out.push(mcNumeric('math-K-count-to-10', 'math', 'K', `What number comes before ${n}?`, n - 1, `The number before ${n} is ${n - 1}.`, 'easy', ['counting', 'sequence'], i, 1));
    i++;
  }
  for (let start = 1; start <= 6; start++) {
    const missingPos = 2; // 0-indexed: third number in the 5-number window
    const seq = [start, start + 1, start + 2, start + 3, start + 4];
    const missing = seq[missingPos]!;
    const display = seq.map((v, idx) => (idx === missingPos ? '__' : v)).join(', ');
    out.push(mcNumeric('math-K-count-to-10', 'math', 'K', `Which number is missing? ${display}`, missing, `The missing number is ${missing}. The sequence is ${seq.join(', ')}.`, 'easy', ['counting', 'sequence'], i, 1));
    i++;
  }
  const emojiSets: [string, string, string][] = [['star', 'stars', '⭐'], ['apple', 'apples', '🍎'], ['cat', 'cats', '🐱'], ['balloon', 'balloons', '🎈']];
  for (const [noun, plural, emoji] of emojiSets) {
    for (let count = 1; count <= 10; count++) {
      out.push(mcNumeric('math-K-count-to-10', 'math', 'K', `How many ${plural} are there? ${rowsOfFive(emoji, count)}`, count, `There ${count === 1 ? `is 1 ${noun}` : `are ${count} ${plural}`}.`, count <= 5 ? 'easy' : 'medium', ['counting', 'visual'], i, 1));
      i++;
    }
  }
}

// math-K-count-to-20: same shape as count-to-10, shifted to 11-20
{
  let i = 0;
  for (let n = 11; n <= 19; n++) {
    out.push(mcNumeric('math-K-count-to-20', 'math', 'K', `What number comes after ${n}?`, n + 1, `The number after ${n} is ${n + 1}.`, 'easy', ['counting', 'sequence'], i, 10));
    i++;
  }
  for (let n = 12; n <= 20; n++) {
    out.push(mcNumeric('math-K-count-to-20', 'math', 'K', `What number comes before ${n}?`, n - 1, `The number before ${n} is ${n - 1}.`, 'easy', ['counting', 'sequence'], i, 10));
    i++;
  }
  for (let start = 11; start <= 16; start++) {
    const missingPos = 2;
    const seq = [start, start + 1, start + 2, start + 3, start + 4];
    const missing = seq[missingPos]!;
    const display = seq.map((v, idx) => (idx === missingPos ? '__' : v)).join(', ');
    out.push(mcNumeric('math-K-count-to-20', 'math', 'K', `Which number is missing? ${display}`, missing, `The missing number is ${missing}. The sequence is ${seq.join(', ')}.`, 'medium', ['counting', 'sequence'], i, 10));
    i++;
  }
  const emojiSets: [string, string][] = [['blocks', '🟦'], ['flowers', '🌷'], ['fish', '🐟'], ['leaves', '🍂']];
  for (const [plural, emoji] of emojiSets) {
    for (let count = 11; count <= 20; count++) {
      out.push(mcNumeric('math-K-count-to-20', 'math', 'K', `How many ${plural} are there? ${rowsOfFive(emoji, count)}`, count, `There are ${count} ${plural}.`, 'medium', ['counting', 'visual'], i, 10));
      i++;
    }
  }
}

// math-K-compare-numbers: greater/less pairs, visual groups, word problems
{
  let i = 0;
  for (let a = 0; a <= 10; a++) {
    for (let b = a + 1; b <= 10; b++) {
      out.push(mcChoice('math-K-compare-numbers', 'math', 'K', `Which number is greater: ${b} or ${a}?`, String(b), [String(a), 'They are equal', 'Cannot tell'], `${b} is greater than ${a}.`, 'easy', ['compare'], i));
      i++;
    }
  }
  for (let a = 0; a <= 10; a++) {
    for (let b = a + 1; b <= 10; b += 2) {
      out.push(mcChoice('math-K-compare-numbers', 'math', 'K', `Which number is less: ${a} or ${b}?`, String(a), [String(b), 'They are equal', 'Cannot tell'], `${a} is less than ${b}.`, 'easy', ['compare'], i));
      i++;
    }
  }
  const compareEmoji: [string, string][] = [['cat', '🐱'], ['dog', '🐶'], ['star', '⭐'], ['apple', '🍎']];
  let ei = 0;
  for (const [noun, emoji] of compareEmoji) {
    for (let x = 1; x <= 8; x++) {
      const y = 9 - x;
      if (y === x || y < 1) continue;
      const more = Math.max(x, y);
      const fewer = Math.min(x, y);
      out.push(mcChoice(
        'math-K-compare-numbers', 'math', 'K',
        `Which group has MORE? Group A: ${emoji.repeat(x)}  Group B: ${emoji.repeat(y)}`,
        x > y ? 'Group A' : 'Group B',
        [x > y ? 'Group B' : 'Group A', 'They are equal', 'Cannot tell'],
        `Group A has ${x} ${noun}${x === 1 ? '' : 's'} and Group B has ${y} ${noun}${y === 1 ? '' : 's'}. ${more} is greater than ${fewer}.`,
        'easy', ['compare', 'visual'], ei
      ));
      ei++;
    }
  }
  const names: [string, string][] = [['Sam', 'Mia'], ['Jack', 'Ava'], ['Leo', 'Zoe'], ['Omar', 'Ruby'], ['Finn', 'Nina']];
  let wi = 0;
  for (const [a, b] of names) {
    for (let countA = 2; countA <= 9; countA += 3) {
      const countB = 9 - countA;
      if (countB === countA || countB < 1) continue;
      const more = countA > countB ? a : b;
      const fewer = countA > countB ? b : a;
      out.push(mcChoice(
        'math-K-compare-numbers', 'math', 'K',
        `${a} has ${countA} crayons. ${b} has ${countB} crayons. Who has MORE crayons?`,
        more, [fewer, 'They have the same', 'Cannot tell'],
        `${a} has ${countA} and ${b} has ${countB}. ${more} has more.`,
        'medium', ['compare', 'word-problem'], wi
      ));
      wi++;
      out.push(mcChoice(
        'math-K-compare-numbers', 'math', 'K',
        `${a} has ${countA} crayons. ${b} has ${countB} crayons. Who has FEWER crayons?`,
        fewer, [more, 'They have the same', 'Cannot tell'],
        `${a} has ${countA} and ${b} has ${countB}. ${fewer} has fewer.`,
        'medium', ['compare', 'word-problem'], wi
      ));
      wi++;
    }
  }
}

// math-K-add-within-5: every a+b<=5 pair, two phrasing templates
{
  let i = 0;
  const items = ['apples', 'blocks', 'balloons', 'stars', 'ducks'];
  for (let a = 0; a <= 5; a++) {
    for (let b = 0; a + b <= 5; b++) {
      const sum = a + b;
      out.push(mcNumeric('math-K-add-within-5', 'math', 'K', `${a} + ${b} = ?`, sum, `${a} + ${b} = ${sum}.`, sum <= 3 ? 'easy' : 'medium', ['addition', 'within-5'], i, 0));
      i++;
      if (a > 0 && b > 0) {
        const item = items[i % items.length]!;
        out.push(mcNumeric('math-K-add-within-5', 'math', 'K', `There are ${a} ${item} on the table. ${b} more ${item} are added. How many ${item} are there now?`, sum, `${a} + ${b} = ${sum}.`, 'easy', ['addition', 'word-problem'], i, 0));
        i++;
      }
    }
  }
  out.push(tf('math-K-add-within-5', 'math', 'K', '2 + 2 = 4', true, 'Yes — 2 + 2 = 4.', 'easy', ['addition', 'within-5']));
  out.push(tf('math-K-add-within-5', 'math', 'K', '3 + 1 = 5', false, 'No — 3 + 1 = 4, not 5.', 'easy', ['addition', 'within-5']));
  out.push(tf('math-K-add-within-5', 'math', 'K', '0 + 4 = 4', true, 'Yes — adding zero does not change a number, so 0 + 4 = 4.', 'easy', ['addition', 'zero']));
  out.push(tf('math-K-add-within-5', 'math', 'K', '2 + 3 = 4', false, 'No — 2 + 3 = 5, not 4.', 'easy', ['addition', 'within-5']));
}

// math-K-subtract-within-5: every a-b>=0 pair with a<=5, two phrasing templates
{
  let i = 0;
  const items = ['cookies', 'toys', 'pencils', 'grapes', 'marbles'];
  for (let a = 0; a <= 5; a++) {
    for (let b = 0; b <= a; b++) {
      const diff = a - b;
      out.push(mcNumeric('math-K-subtract-within-5', 'math', 'K', `${a} - ${b} = ?`, diff, `${a} - ${b} = ${diff}.`, diff <= 2 ? 'easy' : 'medium', ['subtraction', 'within-5'], i, 0));
      i++;
      if (a > 0 && b > 0) {
        const item = items[i % items.length]!;
        out.push(mcNumeric('math-K-subtract-within-5', 'math', 'K', `There are ${a} ${item}. You give away ${b}. How many ${item} are left?`, diff, `${a} - ${b} = ${diff}.`, 'easy', ['subtraction', 'word-problem'], i, 0));
        i++;
      }
    }
  }
  out.push(tf('math-K-subtract-within-5', 'math', 'K', '5 - 2 = 3', true, 'Yes — 5 - 2 = 3.', 'easy', ['subtraction', 'within-5']));
  out.push(tf('math-K-subtract-within-5', 'math', 'K', '4 - 1 = 2', false, 'No — 4 - 1 = 3, not 2.', 'easy', ['subtraction', 'within-5']));
  out.push(tf('math-K-subtract-within-5', 'math', 'K', '3 - 3 = 0', true, 'Yes — subtracting a number from itself always gives 0.', 'easy', ['subtraction', 'within-5']));
  out.push(tf('math-K-subtract-within-5', 'math', 'K', '5 - 0 = 0', false, 'No — subtracting zero does not change a number, so 5 - 0 = 5, not 0.', 'easy', ['subtraction', 'zero']));
}

// math-K-shapes-2d: sides, corners, and real-world examples for each shape
{
  const shapes: Array<{ name: string; sides: number; corners: number; example: string }> = [
    { name: 'circle', sides: 0, corners: 0, example: 'a clock face' },
    { name: 'square', sides: 4, corners: 4, example: 'a checkerboard tile' },
    { name: 'triangle', sides: 3, corners: 3, example: 'a slice of pizza' },
    { name: 'rectangle', sides: 4, corners: 4, example: 'a door' },
    { name: 'pentagon', sides: 5, corners: 5, example: 'home plate in baseball' },
    { name: 'hexagon', sides: 6, corners: 6, example: 'a honeycomb cell' },
  ];
  let i = 0;
  for (const s of shapes) {
    const otherShapes = shapes.filter((x) => x.name !== s.name);
    out.push(mcNumeric('math-K-shapes-2d', 'math', 'K', `How many sides does a ${s.name} have?`, s.sides, s.sides === 0 ? `A circle is round and has no straight sides.` : `A ${s.name} has ${s.sides} sides.`, 'easy', ['shapes', s.name], i, 0));
    i++;
    out.push(mcNumeric('math-K-shapes-2d', 'math', 'K', `How many corners does a ${s.name} have?`, s.corners, s.corners === 0 ? `A circle is round and has no corners.` : `A ${s.name} has ${s.corners} corners.`, 'easy', ['shapes', s.name], i, 0));
    i++;
    out.push(mcChoice('math-K-shapes-2d', 'math', 'K', `Which of these looks like a ${s.name}?`, s.example, distractorsFor(0, 3).map((_, k) => otherShapes[k]!.example), `${s.example[0]!.toUpperCase()}${s.example.slice(1)} is shaped like a ${s.name}.`, 'medium', ['shapes', s.name, 'real-world'], i));
    i++;
    if (s.sides > 0) {
      out.push(tf('math-K-shapes-2d', 'math', 'K', `A ${s.name} has ${s.sides} sides.`, true, `Yes — a ${s.name} has ${s.sides} sides.`, 'easy', ['shapes', s.name]));
    } else {
      out.push(tf('math-K-shapes-2d', 'math', 'K', `A circle has straight sides.`, false, `No — a circle is round, with no straight sides or corners.`, 'easy', ['shapes', 'circle']));
    }
  }
  // Square and rectangle both have 4 sides, so "which shape has exactly 4
  // sides?" is genuinely ambiguous between them (and each would wrongly
  // appear as a "distractor" for the other's version of that question).
  // Ask a disambiguated version for that pair instead of the plain one.
  const sidesCount: Record<number, number> = {};
  for (const s of shapes) if (s.sides > 0) sidesCount[s.sides] = (sidesCount[s.sides] ?? 0) + 1;
  for (const s of shapes.filter((x) => x.sides > 0)) {
    const wrongShapes = shapes.filter((x) => x.name !== s.name && x.sides > 0);
    const wrongNames = distractorsFor(0, 3).map((_, k) => wrongShapes[k % wrongShapes.length]!.name);
    if (sidesCount[s.sides] === 1) {
      out.push(mcChoice('math-K-shapes-2d', 'math', 'K', `Which shape has exactly ${s.sides} sides?`, s.name, wrongNames, `A ${s.name} has exactly ${s.sides} sides.`, 'medium', ['shapes', s.name], i));
    } else if (s.name === 'square') {
      out.push(mcChoice('math-K-shapes-2d', 'math', 'K', 'Which shape has 4 sides that are all the SAME length?', 'square', wrongNames, 'A square has 4 sides, and all 4 are the same length.', 'medium', ['shapes', 'square'], i));
    } else if (s.name === 'rectangle') {
      out.push(mcChoice('math-K-shapes-2d', 'math', 'K', 'Which shape has 4 sides, but they are NOT all the same length?', 'rectangle', wrongNames, 'A rectangle has 4 sides: two longer sides and two shorter sides.', 'medium', ['shapes', 'rectangle'], i));
    }
    i++;
  }
}

// math-K-positional-words: scenario-based usage for each positional word
{
  const words: Array<{ word: string; scenario: string; isTrue: boolean }> = [
    { word: 'above', scenario: 'The kite is flying ___ the trees (higher up than the trees).', isTrue: true },
    { word: 'below', scenario: 'The fish swims ___ the boat (lower than the boat, in the water).', isTrue: true },
    { word: 'beside', scenario: 'The lamp sits ___ the bed (right next to it).', isTrue: true },
    { word: 'in front of', scenario: 'The dog sits ___ the door (facing it, closer to you than the door).', isTrue: true },
    { word: 'behind', scenario: 'The cat hides ___ the couch (on the far side, out of sight).', isTrue: true },
    { word: 'next to', scenario: 'The cup is placed ___ the plate (right beside it).', isTrue: true },
    { word: 'between', scenario: 'The pencil sits ___ the book and the eraser (with one on each side).', isTrue: true },
    { word: 'inside', scenario: 'The toys are kept ___ the box (within it).', isTrue: true },
    { word: 'outside', scenario: 'The bicycle is parked ___ the garage (not within it).', isTrue: true },
    { word: 'under', scenario: 'The shoes are ___ the bed (beneath it).', isTrue: true },
    { word: 'on top of', scenario: 'The hat sits ___ the shelf (resting on its upper surface).', isTrue: true },
  ];
  let i = 0;
  for (const w of words) {
    const distractors = distractorsExclWords(words, w, 3, i);
    out.push(mcChoice('math-K-positional-words', 'math', 'K', `Fill in the blank: ${w.scenario}`, w.word, distractors, `"${w.word}" correctly describes this position.`, 'easy', ['position', 'vocabulary'], i));
    i++;
  }
  const reasoning: Array<{ stmt: string; isTrue: boolean; why: string }> = [
    { stmt: 'If the bird is BEHIND the tree, you cannot see the bird from the front.', isTrue: true, why: 'Behind means on the other side, out of view from the front.' },
    { stmt: 'If a ball is ABOVE the table, it must be touching the table.', isTrue: false, why: 'Above only means higher up — it does not have to be touching.' },
    { stmt: 'If you are BETWEEN two friends, one is on each side of you.', isTrue: true, why: 'Between means in the middle, with one thing on each side.' },
    { stmt: 'INSIDE and OUTSIDE mean the exact same thing.', isTrue: false, why: 'Inside means within something, and outside means not within it — they are opposites.' },
    { stmt: 'If a book is UNDER the table, it is lower than the table.', isTrue: true, why: 'Under means in a lower position than something else.' },
    { stmt: 'ABOVE and BELOW are opposite positional words.', isTrue: true, why: 'Above means higher up, and below means lower down — opposite directions.' },
    { stmt: 'If you sit BESIDE your friend, you are far away from them.', isTrue: false, why: 'Beside means right next to, not far away.' },
  ];
  for (const r of reasoning) {
    out.push(tf('math-K-positional-words', 'math', 'K', r.stmt, r.isTrue, r.why, 'medium', ['position', 'reasoning']));
  }
}

// ═══════════════════════════════════════════════════════════════════════
// GRADE 1
// ═══════════════════════════════════════════════════════════════════════

// math-1-add-within-10: every a+b<=10 with a,b >= 1
{
  let i = 0;
  const cap = 45;
  for (let a = 1; a <= 9 && i < cap; a++) {
    for (let b = 1; a + b <= 10 && i < cap; b++) {
      const sum = a + b;
      out.push(
        mcNumeric(
          'math-1-add-within-10', 'math', '1',
          `${a} + ${b} = ?`, sum,
          `${a} + ${b} = ${sum}.`,
          sum <= 5 ? 'easy' : 'medium', ['addition', 'within-10'], i
        )
      );
      i++;
    }
  }
}

// math-1-subtract-within-10: a-b for a in 2..10
{
  let i = 0;
  const cap = 45;
  for (let a = 2; a <= 10 && i < cap; a++) {
    for (let b = 1; b < a && i < cap; b++) {
      const diff = a - b;
      out.push(
        mcNumeric(
          'math-1-subtract-within-10', 'math', '1',
          `${a} - ${b} = ?`, diff,
          `${a} - ${b} = ${diff}.`,
          diff <= 4 ? 'easy' : 'medium', ['subtraction', 'within-10'], i
        )
      );
      i++;
    }
  }
}

// math-1-add-within-20: every a+b in [11,20] with a,b in 1..19
{
  let i = 0;
  const cap = 90;
  for (let a = 1; a <= 19 && i < cap; a++) {
    for (let b = 1; b <= 19 && i < cap; b++) {
      const sum = a + b;
      if (sum < 11 || sum > 20) continue;
      out.push(
        mcNumeric(
          'math-1-add-within-20', 'math', '1',
          `${a} + ${b} = ?`, sum,
          `${a} + ${b} = ${sum}.`,
          sum <= 15 ? 'medium' : 'hard', ['addition', 'within-20'], i, 0
        )
      );
      i++;
    }
  }
}

// math-1-subtract-within-20: a in 11..20, b in 1..(a-1)
{
  let i = 0;
  const cap = 90;
  for (let a = 11; a <= 20 && i < cap; a++) {
    for (let b = 1; b < a && i < cap; b++) {
      const diff = a - b;
      out.push(
        mcNumeric(
          'math-1-subtract-within-20', 'math', '1',
          `${a} - ${b} = ?`, diff,
          `${a} - ${b} = ${diff}.`,
          diff <= 10 ? 'medium' : 'easy', ['subtraction', 'within-20'], i, 0
        )
      );
      i++;
    }
  }
}

// math-1-place-value-tens: tens/ones questions across every 2-digit number
{
  let i = 0;
  const cap = 90;
  for (let n = 10; n <= 99 && i < cap; n++) {
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    if (i % 2 === 0) {
      out.push(
        mcNumeric(
          'math-1-place-value-tens', 'math', '1',
          `How many tens are in ${n}?`, tens,
          `${n} = ${tens} tens + ${ones} ones.`,
          'easy', ['place-value', 'tens'], i
        )
      );
    } else {
      out.push(
        mcNumeric(
          'math-1-place-value-tens', 'math', '1',
          `How many ones are in ${n}?`, ones,
          `${n} = ${tens} tens + ${ones} ones, so there are ${ones} ones.`,
          'easy', ['place-value', 'ones'], i
        )
      );
    }
    i++;
  }
}

// math-1-compare-2digit: many distinct pairs of 2-digit numbers
{
  let i = 0;
  const cap = 200;
  for (let x = 10; x <= 99 && i < cap; x++) {
    for (let y = x + 1; y <= 99 && i < cap; y++) {
      if ((x + y) % 5 !== 0) continue;
      out.push(
        mcChoice(
          'math-1-compare-2digit', 'math', '1',
          `Which is greater: ${x} or ${y}?`, String(y),
          [String(x), 'They are equal', 'Cannot tell'],
          `${y} > ${x}.`,
          'easy', ['compare', '2-digit'], i
        )
      );
      i++;
    }
  }
  i = 0;
  for (let x = 10; x <= 99 && i < cap; x++) {
    for (let y = x + 1; y <= 99 && i < cap; y++) {
      if ((x + y) % 7 !== 0) continue;
      out.push(
        mcChoice(
          'math-1-compare-2digit', 'math', '1',
          `Which is less: ${x} or ${y}?`, String(x),
          [String(y), 'They are equal', 'Cannot tell'],
          `${x} < ${y}.`,
          'easy', ['compare', '2-digit'], i
        )
      );
      i++;
    }
  }
}

// math-1-mental-add-10: N+10 and N-10 across many N
{
  let i = 0;
  const cap = 78;
  for (let n = 11; n <= 89 && i < cap; n += 1) {
    if (i % 2 === 0) {
      const result = n + 10;
      out.push(
        mcNumeric(
          'math-1-mental-add-10', 'math', '1',
          `What is 10 more than ${n}?`, result,
          `10 more than ${n} is ${result}. The tens digit increases by 1.`,
          'easy', ['mental-math', 'tens'], i
        )
      );
    } else {
      const result = n - 10;
      out.push(
        mcNumeric(
          'math-1-mental-add-10', 'math', '1',
          `What is 10 less than ${n}?`, result,
          `10 less than ${n} is ${result}. The tens digit decreases by 1.`,
          'easy', ['mental-math', 'tens'], i
        )
      );
    }
    i++;
  }
}

// math-1-tell-time-hour: remaining o'clock hours + half-hour for every hour
{
  const hours = [1, 3, 4, 6, 7, 10, 12];
  let i = 0;
  for (const h of hours) {
    const display = `${h}:00`;
    const nextHour = h === 12 ? 1 : h + 1;
    const prevHour = h === 1 ? 12 : h - 1;
    out.push(
      mcChoice(
        'math-1-tell-time-hour', 'math', '1',
        `The hour hand points to ${h} and the minute hand points to 12. What time is it?`, display,
        [`${h}:12`, `${nextHour}:00`, `${prevHour}:00`],
        `When the minute hand is on 12, it is exactly on the hour. The hour hand on ${h} means it is ${display}.`,
        'easy', ['time', 'analog-clock'], i
      )
    );
    i++;
  }
  for (let h = 1; h <= 12; h++) {
    const display = `${h}:30`;
    const nextHour = h === 12 ? 1 : h + 1;
    out.push(
      mcChoice(
        'math-1-tell-time-hour', 'math', '1',
        `The hour hand points between ${h} and ${nextHour}, and the minute hand points to 6. What time is it?`, display,
        [`${h}:06`, `${nextHour}:30`, `${h}:00`],
        `When the minute hand is on 6, half an hour (30 minutes) has passed. The hour hand between ${h} and ${nextHour} means it is ${display}.`,
        'medium', ['time', 'analog-clock', 'half-hour'], i
      )
    );
    i++;
  }
}

// math-1-coins-values: systematically generated coin combinations
{
  function coinPhrase(count: number, singular: string, plural: string): string {
    return `${count} ${count === 1 ? singular : plural}`;
  }
  let i = 0;
  const cap = 60;
  for (let q = 0; q <= 3 && i < cap; q++) {
    for (let d = 0; d <= 4 && i < cap; d++) {
      for (let n = 0; n <= 3 && i < cap; n++) {
        const p = (q + d + n) % 3; // vary penny count (0-2) deterministically
        const coinCount = q + d + n + p;
        if (coinCount < 2 || coinCount > 6) continue;
        const parts: { phrase: string; cents: number }[] = [];
        if (q > 0) parts.push({ phrase: coinPhrase(q, 'quarter', 'quarters'), cents: q * 25 });
        if (d > 0) parts.push({ phrase: coinPhrase(d, 'dime', 'dimes'), cents: d * 10 });
        if (n > 0) parts.push({ phrase: coinPhrase(n, 'nickel', 'nickels'), cents: n * 5 });
        if (p > 0) parts.push({ phrase: coinPhrase(p, 'penny', 'pennies'), cents: p * 1 });
        if (parts.length < 2) continue;
        const cents = parts.reduce((sum, part) => sum + part.cents, 0);
        const desc = parts.map((part) => part.phrase).join(' and ');
        out.push(
          mcNumeric(
            'math-1-coins-values', 'math', '1',
            `How many cents is ${desc}?`, cents,
            `${parts.map((part) => `${part.phrase} = ${part.cents}¢`).join(', ')}. Total: ${cents}¢.`,
            cents <= 30 ? 'easy' : 'medium', ['money', 'coins'], i
          )
        );
        i++;
      }
    }
  }
}

// math-1-shapes-2d-3d: sides AND corners, both directions
{
  const shapes: [string, number][] = [['Triangle', 3], ['Square', 4], ['Pentagon', 5], ['Hexagon', 6], ['Octagon', 8]];
  let i = 0;
  for (const [name, n] of shapes) {
    out.push(
      mcNumeric(
        'math-1-shapes-2d-3d', 'math', '1',
        `How many sides does a ${name.toLowerCase()} have?`, n,
        `A ${name.toLowerCase()} has ${n} sides.`,
        'easy', ['geometry', '2d-shapes'], i, 1
      )
    );
    i++;
    out.push(
      mcNumeric(
        'math-1-shapes-2d-3d', 'math', '1',
        `How many corners (vertices) does a ${name.toLowerCase()} have?`, n,
        `A ${name.toLowerCase()} has ${n} corners, one where each pair of sides meets.`,
        'easy', ['geometry', '2d-shapes', 'vertices'], i, 1
      )
    );
    i++;
  }
  const reverseOrder: [number, string, string[]][] = [
    [3, 'Triangle', ['Pentagon', 'Hexagon', 'Square']],
    [4, 'Square', ['Triangle', 'Pentagon', 'Hexagon']],
    [6, 'Hexagon', ['Pentagon', 'Octagon', 'Square']],
    [8, 'Octagon', ['Hexagon', 'Pentagon', 'Square']],
    [5, 'Pentagon', ['Square', 'Hexagon', 'Octagon']],
  ];
  for (const [n, name, wrongs] of reverseOrder) {
    out.push(
      mcChoice(
        'math-1-shapes-2d-3d', 'math', '1',
        `Which shape has exactly ${n} sides?`, name, wrongs,
        `A ${name.toLowerCase()} has exactly ${n} sides.`,
        'medium', ['geometry', '2d-shapes'], i
      )
    );
    i++;
    out.push(
      mcChoice(
        'math-1-shapes-2d-3d', 'math', '1',
        `Which shape has exactly ${n} corners?`, name, wrongs,
        `A ${name.toLowerCase()} has exactly ${n} corners.`,
        'medium', ['geometry', '2d-shapes', 'vertices'], i
      )
    );
    i++;
  }
}

// math-1-partition-shapes: true/false over many shape x parts combinations
{
  const shapeNames = ['circle', 'square', 'rectangle', 'hexagon', 'triangle', 'octagon'];
  const partNames: [number, string][] = [[2, 'halves'], [3, 'thirds'], [4, 'fourths'], [4, 'quarters'], [5, 'fifths'], [6, 'sixths']];
  const singular: Record<string, string> = { halves: 'half', thirds: 'third', fourths: 'fourth', quarters: 'quarter', fifths: 'fifth', sixths: 'sixth' };
  const article = (shape: string) => (/^[aeiou]/.test(shape) ? 'an' : 'a');
  let i = 0;
  const cap = 36;
  for (const shape of shapeNames) {
    for (const [parts, correctName] of partNames) {
      if (i >= cap) break;
      // Alternate between the true statement and a deliberately mismatched one.
      // Excludes any name sharing `parts` with the correct one (fourths and
      // quarters are both valid names for 4 equal parts, so swapping between
      // them would not actually make the statement false).
      const useWrongName = i % 3 === 2;
      const wrongNamePool = partNames.filter(([p]) => p !== parts).map(([, nm]) => nm);
      const shownName = useWrongName ? wrongNamePool[i % wrongNamePool.length]! : correctName;
      const isTrue = !useWrongName;
      out.push(
        tf(
          'math-1-partition-shapes', 'math', '1',
          `If you cut ${article(shape)} ${shape} into ${parts} equal parts, each part is called a ${singular[shownName]}.`,
          isTrue,
          isTrue
            ? `Yes — ${parts} equal parts are called ${correctName}.`
            : `No — ${parts} equal parts are called ${correctName}, not ${singular[shownName]}.`,
          'medium', ['geometry', 'fractions']
        )
      );
      i++;
    }
    if (i >= cap) break;
  }
}

// math-1-measure-length: compare many unit-counts
{
  const units = ['paperclips', 'blocks', 'hand-spans', 'steps', 'cubes'];
  const objectPairs: [string, string][] = [['pencil', 'marker'], ['crayon', 'ruler'], ['spoon', 'toothbrush'], ['book', 'notebook']];
  let i = 0;
  const cap = 250;
  for (const unit of units) {
    for (const [obj1, obj2] of objectPairs) {
      for (let a = 2; a <= 20 && i < cap; a++) {
        for (let b = 2; b <= 20 && i < cap; b++) {
          if ((a + b) % 6 !== 0) continue;
    if (a === b) {
      out.push(
        mcChoice(
          'math-1-measure-length', 'math', '1',
          `A ${obj1} is ${a} ${unit} long. A ${obj2} is ${b} ${unit} long. Which is longer?`, 'They are the same length',
          [`The ${obj1}`, `The ${obj2}`, 'There is no way to tell'],
          `${a} ${unit} equals ${b} ${unit}, so they are the same length.`,
          'medium', ['measurement', 'length', 'compare'], i
        )
      );
    } else {
      const longer = a > b ? `The ${obj1}` : `The ${obj2}`;
      out.push(
        mcChoice(
          'math-1-measure-length', 'math', '1',
          `A ${obj1} is ${a} ${unit} long. A ${obj2} is ${b} ${unit} long. Which is longer?`, longer,
          [longer === `The ${obj1}` ? `The ${obj2}` : `The ${obj1}`, 'They are the same length', 'There is no way to tell'],
          `${a} ${unit} is ${a > b ? 'more' : 'less'} than ${b} ${unit}, so ${longer.toLowerCase()} is longer.`,
          'easy', ['measurement', 'length', 'compare'], i
        )
      );
    }
    i++;
        }
      }
    }
  }
}

// math-1-represent-data: multiple small datasets, three question angles each
{
  const datasets: [string, [string, number][]][] = [
    ['pets', [['Dog', 6], ['Cat', 4], ['Fish', 1]]],
    ['colors', [['Blue', 7], ['Red', 5], ['Green', 3]]],
    ['sports', [['Soccer', 8], ['Basketball', 4], ['Tennis', 2]]],
    ['snacks', [['Apple', 9], ['Pretzel', 6], ['Grapes', 3]]],
    ['weather', [['Sunny', 12], ['Cloudy', 7], ['Rainy', 2]]],
    ['books', [['Mystery', 5], ['Comic', 9], ['Fairy Tale', 4]]],
  ];
  let i = 0;
  for (const [topic, cats] of datasets) {
    const [nameA, countA] = cats[0]!;
    const [nameB, countB] = cats[1]!;
    const [nameC, countC] = cats[2]!;
    const total = countA + countB + countC;
    const desc = `${nameA} = ${countA}, ${nameB} = ${countB}, ${nameC} = ${countC}`;
    out.push(
      mcNumeric(
        'math-1-represent-data', 'math', '1',
        `A class voted for their favorite ${topic}: ${desc}. How many votes were counted in total?`, total,
        `${countA} + ${countB} + ${countC} = ${total}.`,
        'medium', ['data', 'total'], i
      )
    );
    i++;
    const maxCat = cats.reduce((p, c) => (c[1] > p[1] ? c : p));
    out.push(
      mcChoice(
        'math-1-represent-data', 'math', '1',
        `Using the same ${topic} data (${desc}), which was chosen the most?`, maxCat[0],
        cats.filter((c) => c[0] !== maxCat[0]).map((c) => c[0]).concat('They are tied').slice(0, 3),
        `${maxCat[0]} was chosen ${maxCat[1]} times, more than the others.`,
        'easy', ['data', 'compare'], i
      )
    );
    i++;
    const minCat = cats.reduce((p, c) => (c[1] < p[1] ? c : p));
    out.push(
      mcChoice(
        'math-1-represent-data', 'math', '1',
        `Using the same ${topic} data (${desc}), which was chosen the fewest times?`, minCat[0],
        cats.filter((c) => c[0] !== minCat[0]).map((c) => c[0]).concat('They are tied').slice(0, 3),
        `${minCat[0]} was chosen only ${minCat[1]} times, fewer than the others.`,
        'easy', ['data', 'compare'], i
      )
    );
    i++;
    const diff = maxCat[1] - minCat[1];
    out.push(
      mcNumeric(
        'math-1-represent-data', 'math', '1',
        `Using the same ${topic} data (${desc}), how many more votes did ${maxCat[0]} get than ${minCat[0]}?`, diff,
        `${maxCat[1]} - ${minCat[1]} = ${diff}.`,
        'hard', ['data', 'compare', 'subtraction'], i
      )
    );
    i++;
  }
}

// math-1-count-to-120: what comes after / before, across the full range
{
  let i = 0;
  const cap = 100;
  for (let n = 2; n <= 119 && i < cap; n += 1) {
    if (i % 2 === 0) {
      out.push(
        mcNumeric(
          'math-1-count-to-120', 'math', '1',
          `What number comes after ${n}?`, n + 1,
          `The number after ${n} is ${n + 1}.`,
          'easy', ['counting', 'sequence'], i
        )
      );
    } else {
      out.push(
        mcNumeric(
          'math-1-count-to-120', 'math', '1',
          `What number comes before ${n}?`, n - 1,
          `The number before ${n} is ${n - 1}.`,
          'easy', ['counting', 'sequence'], i
        )
      );
    }
    i++;
  }
}

// math-1-add-within-100: two-digit sums across a wide range
{
  let i = 0;
  const cap = 300;
  for (let a = 10; a <= 98 && i < cap; a++) {
    for (let b = 1; b <= 98 - a && i < cap; b++) {
      if (a + b <= 20) continue; // already exhaustively covered by math-1-add-within-20
      if ((a + b) % 3 !== 0) continue;
      const sum = a + b;
      out.push(
        mcNumeric(
          'math-1-add-within-100', 'math', '1',
          `${a} + ${b} = ?`, sum,
          `${a} + ${b}: add the tens, then the ones. ${a} + ${b} = ${sum}.`,
          sum <= 50 ? 'medium' : 'hard', ['addition', 'within-100'], i
        )
      );
      i++;
    }
  }
}

// math-1-word-problems: templated scenarios across names x items x numbers
{
  const names = [
    'Jack', 'Priya', 'Noah', 'Ava', 'Leo', 'Zoe', 'Omar', 'Ruby', 'Mia', 'Sam', 'Lily', 'Finn',
    'Grace', 'Henry', 'Nina', 'Theo', 'Isla', 'Kai', 'Maya', 'Oscar', 'Vera', 'Diego', 'Luna', 'Felix',
  ];
  const items = [
    'toy cars', 'balloons', 'stickers', 'cookies', 'marbles', 'crayons', 'shells', 'grapes', 'buttons', 'beads', 'coins', 'cards',
    'pencils', 'erasers', 'blocks', 'bracelets', 'ribbons', 'pebbles', 'stamps', 'feathers', 'leaves', 'acorns', 'jellybeans', 'paperclips',
  ];
  let i = 0;
  for (let idx = 0; idx < names.length; idx++) {
    const name = names[idx]!;
    const item = items[idx]!;
    // Several distinct (start, change) pairs per name/item, not just one,
    // for genuine variety instead of a single fixed scenario per pair.
    for (let start = 3; start <= 18; start++) {
      for (let change = 2; change <= 15; change++) {
        if ((start + change + idx) % 11 !== 0) continue;
        if (idx % 2 === 0) {
          const result = start + change;
          out.push(
            mcNumeric(
              'math-1-word-problems', 'math', '1',
              `${name} has ${start} ${item}. ${name} gets ${change} more. How many ${item} does ${name} have now?`, result,
              `${start} + ${change} = ${result}.`,
              'easy', ['word-problem', 'addition'], i
            )
          );
        } else {
          if (change > start) continue;
          const result = start - change;
          out.push(
            mcNumeric(
              'math-1-word-problems', 'math', '1',
              `${name} has ${start} ${item}. ${name} gives away ${change}. How many ${item} does ${name} have left?`, result,
              `${start} - ${change} = ${result}.`,
              'easy', ['word-problem', 'subtraction'], i
            )
          );
        }
        i++;
      }
    }
  }
}

// math-1-equal-sign: true/false equations across many combinations
{
  let i = 0;
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 9; b++) {
      const lhs = a + b;
      if (lhs > 20) continue;
      // Alternate between a true restatement and a deliberately false one.
      const makeFalse = (a + b) % 3 === 0;
      const rhsVal = makeFalse ? lhs + 1 : lhs;
      const c = Math.max(1, Math.floor(rhsVal / 2));
      const d = rhsVal - c;
      if (d < 0) continue;
      const isTrue = c + d === lhs;
      out.push(
        tf(
          'math-1-equal-sign', 'math', '1',
          `${a} + ${b} = ${c} + ${d}`,
          isTrue,
          isTrue
            ? `Both sides equal ${lhs}, so this equation is true.`
            : `The left side equals ${lhs} and the right side equals ${c + d} — they are not the same, so this equation is false.`,
          'medium', ['equal-sign', 'true-false']
        )
      );
      i++;
    }
  }
  // Same idea, but comparing a sum directly to a single number instead of
  // another sum — a different (and equally common) way this concept is
  // tested, so it is new content rather than a reshuffle of the above.
  for (let a = 1; a <= 19; a++) {
    for (let b = 1; b <= 19; b++) {
      const lhs = a + b;
      if (lhs > 20) continue;
      const makeFalse = (a + b) % 4 === 0;
      const shown = makeFalse ? lhs + (1 + (i % 3)) : lhs;
      const isTrue = shown === lhs;
      out.push(
        tf(
          'math-1-equal-sign', 'math', '1',
          `${a} + ${b} = ${shown}`,
          isTrue,
          isTrue
            ? `${a} + ${b} = ${lhs}, so this equation is true.`
            : `${a} + ${b} = ${lhs}, not ${shown}, so this equation is false.`,
          'medium', ['equal-sign', 'true-false']
        )
      );
      i++;
    }
  }
  // And a subtraction-based version, within the same within-20 scope.
  for (let a = 2; a <= 20; a++) {
    for (let b = 1; b < a; b++) {
      if ((a + b) % 2 !== 0) continue;
      const lhs = a - b;
      const makeFalse = (a + b) % 3 === 1;
      const shown = makeFalse ? lhs + (1 + (i % 3)) : lhs;
      const isTrue = shown === lhs;
      out.push(
        tf(
          'math-1-equal-sign', 'math', '1',
          `${a} - ${b} = ${shown}`,
          isTrue,
          isTrue
            ? `${a} - ${b} = ${lhs}, so this equation is true.`
            : `${a} - ${b} = ${lhs}, not ${shown}, so this equation is false.`,
          'medium', ['equal-sign', 'true-false']
        )
      );
      i++;
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════
// GRADE 2
// ═══════════════════════════════════════════════════════════════════════

// math-2-add-within-20: full combinatorial range, review-depth for grade 2
{
  let i = 0;
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; a + b <= 20; b++) {
      const sum = a + b;
      out.push(mcNumeric('math-2-add-within-20', 'math', '2', `${a} + ${b} = ?`, sum, `${a} + ${b} = ${sum}.`, sum <= 10 ? 'easy' : 'medium', ['addition', 'within-20'], i, 0));
      i++;
    }
  }
}

// math-2-subtract-within-20
{
  let i = 0;
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; b <= a; b++) {
      const diff = a - b;
      out.push(mcNumeric('math-2-subtract-within-20', 'math', '2', `${a} - ${b} = ?`, diff, `${a} - ${b} = ${diff}.`, diff <= 10 ? 'easy' : 'medium', ['subtraction', 'within-20'], i, 0));
      i++;
    }
  }
}

// math-2-add-within-100: sampled across the full range (too large to enumerate exhaustively)
{
  let i = 0;
  const cap = 160;
  for (let a = 0; a <= 99 && i < cap; a++) {
    const b = 1 + ((a * 13 + 7) % Math.max(1, Math.min(99 - a, 40)));
    if (a + b > 100) continue;
    if (a + b <= 20) continue; // already exhaustively covered by math-2-add-within-20
    const sum = a + b;
    out.push(mcNumeric('math-2-add-within-100', 'math', '2', `${a} + ${b} = ?`, sum, `${a} + ${b} = ${sum}.`, sum <= 50 ? 'medium' : 'hard', ['addition', 'within-100'], i, 0));
    i++;
  }
}

// math-2-subtract-within-100
{
  let i = 0;
  const cap = 160;
  for (let a = 1; a <= 100 && i < cap; a++) {
    // A single `(k*a + c) % min(a, N)` always collapses to a constant for
    // a <= N, since k*a mod a = 0 for any integer k — the inner mod by a
    // fixed prime (unrelated to a) scrambles the value first so the outer
    // mod by span doesn't degenerate.
    const raw = (a * 11 + 3) % 97;
    const span = Math.max(1, Math.min(a, 50));
    const b = 1 + (raw % span);
    if (b > a) continue;
    if (a <= 20) continue; // already exhaustively covered by math-2-subtract-within-20
    const diff = a - b;
    out.push(mcNumeric('math-2-subtract-within-100', 'math', '2', `${a} - ${b} = ?`, diff, `${a} - ${b} = ${diff}.`, a <= 50 ? 'medium' : 'hard', ['subtraction', 'within-100'], i, 0));
    i++;
  }
}

// math-2-even-odd: sampled across 0-999
{
  let i = 0;
  const cap = 70;
  for (let n = 0; n <= 999 && i < cap; n += 14) {
    const isEven = n % 2 === 0;
    out.push(tf('math-2-even-odd', 'math', '2', `${n} is an even number.`, isEven, isEven ? `Yes — ${n} ends in ${n % 10}, which is even, so ${n} is even.` : `No — ${n} ends in ${n % 10}, which is odd, so ${n} is odd, not even.`, 'easy', ['even-odd']));
    i++;
  }
  i = 0;
  for (let n = 1; n <= 999 && i < cap; n += 17) {
    const isEven = n % 2 === 0;
    out.push(mcChoice('math-2-even-odd', 'math', '2', `Is ${n} even or odd?`, isEven ? 'Even' : 'Odd', [isEven ? 'Odd' : 'Even', 'Neither', 'Both'], `${n} ends in ${n % 10}, which is ${isEven ? 'even' : 'odd'}, so ${n} is ${isEven ? 'even' : 'odd'}.`, 'easy', ['even-odd'], i));
    i++;
  }
}

// math-2-arrays: rows x columns, introducing repeated addition / multiplication
{
  let i = 0;
  for (let rows = 1; rows <= 10; rows++) {
    for (let cols = 1; cols <= 10; cols++) {
      const total = rows * cols;
      const rowWord = rows === 1 ? 'row' : 'rows';
      const colWord = cols === 1 ? 'column' : 'columns';
      const objectWord = total === 1 ? 'object' : 'objects';
      out.push(mcNumeric('math-2-arrays', 'math', '2', `An array has ${rows} ${rowWord} and ${cols} ${colWord}. How many objects are in the array?`, total, `${rows} ${rowWord} × ${cols} ${colWord} = ${total} ${objectWord}. You can also add ${cols} a total of ${rows} times.`, total <= 20 ? 'easy' : 'medium', ['arrays', 'multiplication'], i, 0));
      i++;
    }
  }
}

// math-2-place-value-100s: hundreds/tens/ones for 3-digit numbers
{
  let i = 0;
  const cap = 120;
  for (let n = 100; n <= 999 && i < cap; n += 7) {
    const hundreds = Math.floor(n / 100);
    const tens = Math.floor((n % 100) / 10);
    const ones = n % 10;
    const field = i % 3;
    if (field === 0) {
      out.push(mcNumeric('math-2-place-value-100s', 'math', '2', `How many hundreds are in ${n}?`, hundreds, `${n} = ${hundreds} hundreds + ${tens} tens + ${ones} ones.`, 'easy', ['place-value', 'hundreds'], i));
    } else if (field === 1) {
      out.push(mcNumeric('math-2-place-value-100s', 'math', '2', `How many tens are in ${n}?`, tens, `${n} = ${hundreds} hundreds + ${tens} tens + ${ones} ones.`, 'easy', ['place-value', 'tens'], i));
    } else {
      out.push(mcNumeric('math-2-place-value-100s', 'math', '2', `How many ones are in ${n}?`, ones, `${n} = ${hundreds} hundreds + ${tens} tens + ${ones} ones.`, 'easy', ['place-value', 'ones'], i));
    }
    i++;
  }
}

// math-2-count-to-1000: after/before/skip-counting
{
  let i = 0;
  const cap = 50;
  for (let n = 1; n <= 998 && i < cap; n += 21) {
    out.push(mcNumeric('math-2-count-to-1000', 'math', '2', `What number comes after ${n}?`, n + 1, `The number after ${n} is ${n + 1}.`, 'easy', ['counting', 'sequence'], i));
    i++;
  }
  i = 0;
  for (let n = 2; n <= 999 && i < cap; n += 21) {
    out.push(mcNumeric('math-2-count-to-1000', 'math', '2', `What number comes before ${n}?`, n - 1, `The number before ${n} is ${n - 1}.`, 'easy', ['counting', 'sequence'], i));
    i++;
  }
  i = 0;
  for (let n = 0; n <= 900 && i < 25; n += 40) {
    out.push(mcNumeric('math-2-count-to-1000', 'math', '2', `Skip count by 10s: ${n}, ${n + 10}, ${n + 20}, ___?`, n + 30, `Counting by 10s: ${n}, ${n + 10}, ${n + 20}, ${n + 30}.`, 'medium', ['counting', 'skip-count-10'], i, 0));
    i++;
  }
  i = 0;
  for (let n = 0; n <= 600 && i < 25; n += 110) {
    out.push(mcNumeric('math-2-count-to-1000', 'math', '2', `Skip count by 100s: ${n}, ${n + 100}, ${n + 200}, ___?`, n + 300, `Counting by 100s: ${n}, ${n + 100}, ${n + 200}, ${n + 300}.`, 'medium', ['counting', 'skip-count-100'], i, 0));
    i++;
  }
}

// math-2-read-write-numbers-1000: number <-> written-word form
{
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tensWords = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function numberToWords(n: number): string {
    const h = Math.floor(n / 100);
    const rest = n % 100;
    const parts: string[] = [];
    if (h > 0) parts.push(`${ones[h]} hundred`);
    if (rest >= 10 && rest < 20) {
      parts.push(teens[rest - 10]!);
    } else {
      const t = Math.floor(rest / 10);
      const o = rest % 10;
      if (t > 0) parts.push(o > 0 ? `${tensWords[t]}-${ones[o]}` : tensWords[t]!);
      else if (o > 0) parts.push(ones[o]!);
    }
    return parts.length > 0 ? parts.join(' ') : 'zero';
  }
  let i = 0;
  const cap = 100;
  for (let n = 100; n <= 999 && i < cap; n += 9) {
    const words = numberToWords(n);
    out.push(mcChoice('math-2-read-write-numbers-1000', 'math', '2', `Write ${n} in words.`, words, [numberToWords(n + 1), numberToWords(n - 1 >= 100 ? n - 1 : n + 11), numberToWords(n + 10 <= 999 ? n + 10 : n - 10)], `${n} is written as "${words}".`, 'medium', ['number-words'], i));
    i++;
  }
  i = 0;
  for (let n = 100; n <= 999 && i < cap; n += 9) {
    const words = numberToWords(n);
    out.push(mcNumeric('math-2-read-write-numbers-1000', 'math', '2', `What number is written as "${words}"?`, n, `"${words}" is the number ${n}.`, 'medium', ['number-words'], i));
    i++;
  }
}

// math-2-compare-3-digit
{
  let i = 0;
  const cap = 130;
  for (let x = 100; x <= 989 && i < cap; x += 7) {
    const y = 1099 - x;
    if (y === x || y < 100 || y > 999) continue;
    const greater = Math.max(x, y);
    const lesser = Math.min(x, y);
    out.push(mcChoice('math-2-compare-3-digit', 'math', '2', `Which is greater: ${x} or ${y}?`, String(greater), [String(lesser), 'They are equal', 'Cannot tell'], `${greater} > ${lesser}.`, 'medium', ['compare', '3-digit'], i));
    i++;
  }
  i = 0;
  for (let x = 110; x <= 980 && i < 40; x += 23) {
    const y = 1099 - x;
    if (y === x || y < 100 || y > 999) continue;
    const lesser = Math.min(x, y);
    const greater = Math.max(x, y);
    out.push(mcChoice('math-2-compare-3-digit', 'math', '2', `Which is less: ${x} or ${y}?`, String(lesser), [String(greater), 'They are equal', 'Cannot tell'], `${lesser} < ${greater}.`, 'medium', ['compare', '3-digit'], i));
    i++;
  }
}

// math-2-add-within-1000: sampled across the full range
{
  let i = 0;
  const cap = 160;
  for (let a = 0; a <= 999 && i < cap; a += 3) {
    const b = 1 + ((a * 17 + 5) % Math.max(1, Math.min(999 - a, 400)));
    if (a + b > 999) continue;
    if (a + b <= 100) continue; // already covered by math-2-add-within-20/100
    const sum = a + b;
    out.push(mcNumeric('math-2-add-within-1000', 'math', '2', `${a} + ${b} = ?`, sum, `${a} + ${b} = ${sum}. Add the hundreds, then the tens, then the ones.`, sum <= 500 ? 'medium' : 'hard', ['addition', 'within-1000'], i, 0));
    i++;
  }
}

// math-2-subtract-within-1000
{
  let i = 0;
  const cap = 160;
  for (let a = 10; a <= 999 && i < cap; a += 3) {
    const raw = (a * 19 + 11) % 997;
    const span = Math.max(1, Math.min(a, 400));
    const b = 1 + (raw % span);
    if (b > a) continue;
    if (a <= 100) continue; // already covered by math-2-subtract-within-20/100
    const diff = a - b;
    out.push(mcNumeric('math-2-subtract-within-1000', 'math', '2', `${a} - ${b} = ?`, diff, `${a} - ${b} = ${diff}.`, a <= 500 ? 'medium' : 'hard', ['subtraction', 'within-1000'], i, 0));
    i++;
  }
}

// math-2-mental-math-10-100: N+-10 and N+-100 shortcuts
{
  let i = 0;
  const cap = 90;
  for (let n = 10; n <= 889 && i < cap; n += 9) {
    const op = i % 4;
    if (op === 0) out.push(mcNumeric('math-2-mental-math-10-100', 'math', '2', `What is 10 more than ${n}?`, n + 10, `10 more than ${n} is ${n + 10}. The tens digit increases by 1.`, 'easy', ['mental-math', 'plus-10'], i, 0));
    else if (op === 1) out.push(mcNumeric('math-2-mental-math-10-100', 'math', '2', `What is 10 less than ${n}?`, n - 10, `10 less than ${n} is ${n - 10}. The tens digit decreases by 1.`, 'easy', ['mental-math', 'minus-10'], i, 0));
    else if (op === 2) out.push(mcNumeric('math-2-mental-math-10-100', 'math', '2', `What is 100 more than ${n}?`, n + 100, `100 more than ${n} is ${n + 100}. The hundreds digit increases by 1.`, 'medium', ['mental-math', 'plus-100'], i, 0));
    else out.push(mcNumeric('math-2-mental-math-10-100', 'math', '2', `What is 100 less than ${n}?`, Math.max(0, n - 100), `100 less than ${n} is ${Math.max(0, n - 100)}.`, 'medium', ['mental-math', 'minus-100'], i, 0));
    i++;
  }
}

// math-2-measure-length: counting units, estimating
{
  let i = 0;
  const units: [string, number][] = [['inches', 12], ['centimeters', 30]];
  const objects = ['pencil', 'crayon', 'book', 'shoe', 'phone', 'marker', 'eraser', 'ruler'];
  for (const [unit, maxLen] of units) {
    for (const obj of objects) {
      const length = 2 + (i % (maxLen - 2));
      out.push(mcNumeric('math-2-measure-length', 'math', '2', `A ${obj} measures ${length} ${unit} long using a ruler. How many ${unit} long is the ${obj}?`, length, `The ${obj} is ${length} ${unit} long, as shown on the ruler.`, 'easy', ['measurement', 'length', unit], i, 1));
      i++;
    }
  }
}

// math-2-compare-lengths
{
  let i = 0;
  const units = ['inches', 'centimeters', 'feet'];
  for (const unit of units) {
    for (let a = 2; a <= 20; a++) {
      const b = 22 - a;
      if (b === a || b < 1) continue;
      const longer = a > b ? 'The first object' : 'The second object';
      out.push(mcChoice('math-2-compare-lengths', 'math', '2', `The first object is ${a} ${unit} long. The second object is ${b} ${unit} long. Which is longer?`, longer, [longer === 'The first object' ? 'The second object' : 'The first object', 'They are the same length', 'Cannot tell'], `${a} ${unit} is ${a > b ? 'more' : 'less'} than ${b} ${unit}, so ${longer.toLowerCase()} is longer.`, 'easy', ['measurement', 'compare', unit], i));
      i++;
    }
  }
}

// math-2-word-problems-length
{
  const names = ['Jack', 'Priya', 'Noah', 'Ava', 'Leo', 'Zoe', 'Omar', 'Ruby', 'Mia', 'Sam', 'Lily', 'Finn', 'Grace', 'Henry', 'Nina', 'Theo'];
  let i = 0;
  for (const name of names) {
    const op: 'sum' | 'diff' = i % 2 === 0 ? 'sum' : 'diff';
    const a = 10 + ((i * 7) % 40);
    const b = 5 + ((i * 3) % 20);
    if (op === 'sum') {
      const total = a + b;
      out.push(mcNumeric('math-2-word-problems-length', 'math', '2', `${name} has a ribbon that is ${a} inches long. They tie on another piece that is ${b} inches long. How long is the ribbon now?`, total, `${a} + ${b} = ${total} inches.`, 'medium', ['measurement', 'word-problem'], i));
    } else {
      const total = a + b;
      const result = total - b;
      out.push(mcNumeric('math-2-word-problems-length', 'math', '2', `${name} has a rope that is ${total} inches long. They cut off ${b} inches. How long is the rope now?`, result, `${total} - ${b} = ${result} inches.`, 'medium', ['measurement', 'word-problem'], i));
    }
    i++;
  }
}

// math-2-tell-time: 5-minute increments
{
  let i = 0;
  for (let h = 1; h <= 12; h++) {
    for (let m = 0; m < 60; m += 5) {
      const display = `${h}:${String(m).padStart(2, '0')}`;
      const minuteHandPos = m === 0 ? '12' : String(m / 5);
      const nextHour = h === 12 ? 1 : h + 1;
      out.push(mcChoice('math-2-tell-time', 'math', '2', `The hour hand points near ${h} and the minute hand points to ${minuteHandPos} (${m} minutes). What time is it?`, display, [`${h}:${String((m + 5) % 60).padStart(2, '0')}`, `${nextHour}:${String(m).padStart(2, '0')}`, `${h}:${String((m + 10) % 60).padStart(2, '0')}`], `When the minute hand points to ${minuteHandPos}, that means ${m} minutes have passed, so the time is ${display}.`, m === 0 || m === 30 ? 'easy' : 'medium', ['time', 'analog-clock'], i));
      i++;
    }
  }
}

// math-2-money: coin and bill combinations
{
  function coinPhrase(count: number, singular: string, plural: string): string {
    return `${count} ${count === 1 ? singular : plural}`;
  }
  let i = 0;
  const cap = 130;
  for (let d1 = 0; d1 <= 2 && i < cap; d1++) {
    for (let q = 0; q <= 3 && i < cap; q++) {
      for (let d = 0; d <= 4 && i < cap; d++) {
        for (let n = 0; n <= 3 && i < cap; n++) {
          const p = (q + d + n + d1) % 4;
          const coinCount = d1 + q + d + n + p;
          if (coinCount < 2 || coinCount > 7) continue;
          const parts: { phrase: string; cents: number }[] = [];
          if (d1 > 0) parts.push({ phrase: coinPhrase(d1, 'dollar', 'dollars'), cents: d1 * 100 });
          if (q > 0) parts.push({ phrase: coinPhrase(q, 'quarter', 'quarters'), cents: q * 25 });
          if (d > 0) parts.push({ phrase: coinPhrase(d, 'dime', 'dimes'), cents: d * 10 });
          if (n > 0) parts.push({ phrase: coinPhrase(n, 'nickel', 'nickels'), cents: n * 5 });
          if (p > 0) parts.push({ phrase: coinPhrase(p, 'penny', 'pennies'), cents: p * 1 });
          if (parts.length < 2) continue;
          const cents = parts.reduce((sum, part) => sum + part.cents, 0);
          const desc = parts.map((part) => part.phrase).join(', ');
          const dollars = Math.floor(cents / 100);
          const remainder = cents % 100;
          const display = dollars > 0 ? `$${dollars}.${String(remainder).padStart(2, '0')}` : `${cents}¢`;
          out.push(mcChoice('math-2-money', 'math', '2', `How much money is ${desc}?`, display, [cents <= 500 ? `${cents + 5}¢` : `$${dollars}.${String((remainder + 5) % 100).padStart(2, '0')}`, cents <= 500 ? `${Math.max(0, cents - 5)}¢` : `$${dollars}.${String(Math.max(0, remainder - 5)).padStart(2, '0')}`, cents <= 500 ? `${cents + 10}¢` : `$${dollars + 1}.${String(remainder).padStart(2, '0')}`], `${parts.map((part) => `${part.phrase} = ${part.cents}¢`).join(', ')}. Total: ${display}.`, cents <= 100 ? 'easy' : 'medium', ['money'], i));
          i++;
        }
      }
    }
  }
}

// math-2-picture-graphs
{
  const datasets: [string, [string, number][]][] = [
    ['favorite fruit', [['Apple', 8], ['Banana', 5], ['Grape', 3], ['Orange', 6]]],
    ['pets owned', [['Dog', 10], ['Cat', 7], ['Fish', 4], ['Bird', 2]]],
    ['favorite season', [['Summer', 9], ['Winter', 6], ['Fall', 5], ['Spring', 7]]],
    ['sports played', [['Soccer', 11], ['Basketball', 6], ['Tennis', 3], ['Swimming', 8]]],
  ];
  let i = 0;
  for (const [topic, cats] of datasets) {
    const desc = cats.map(([name, count]) => `${name} = ${count}`).join(', ');
    const total = cats.reduce((sum, [, c]) => sum + c, 0);
    out.push(mcNumeric('math-2-picture-graphs', 'math', '2', `A picture graph shows votes for ${topic}: ${desc}. How many votes were counted in total?`, total, `${cats.map(([, c]) => c).join(' + ')} = ${total}.`, 'medium', ['data', 'total'], i));
    i++;
    const maxCat = cats.reduce((p, c) => (c[1] > p[1] ? c : p));
    out.push(mcChoice('math-2-picture-graphs', 'math', '2', `Using the same ${topic} data (${desc}), which was the most popular?`, maxCat[0], cats.filter((c) => c[0] !== maxCat[0]).map((c) => c[0]), `${maxCat[0]} had the most votes (${maxCat[1]}).`, 'easy', ['data', 'compare'], i));
    i++;
    const minCat = cats.reduce((p, c) => (c[1] < p[1] ? c : p));
    out.push(mcChoice('math-2-picture-graphs', 'math', '2', `Using the same ${topic} data (${desc}), which was the least popular?`, minCat[0], cats.filter((c) => c[0] !== minCat[0]).map((c) => c[0]), `${minCat[0]} had the fewest votes (${minCat[1]}).`, 'easy', ['data', 'compare'], i));
    i++;
    const diff = maxCat[1] - minCat[1];
    out.push(mcNumeric('math-2-picture-graphs', 'math', '2', `Using the same ${topic} data (${desc}), how many more votes did ${maxCat[0]} get than ${minCat[0]}?`, diff, `${maxCat[1]} - ${minCat[1]} = ${diff}.`, 'hard', ['data', 'subtraction'], i));
    i++;
  }
}

// math-2-2d-shapes: sides, angles, equal-sides attributes
{
  const shapes: Array<{ name: string; sides: number; angles: number; equalSides: boolean }> = [
    { name: 'triangle', sides: 3, angles: 3, equalSides: false },
    { name: 'square', sides: 4, angles: 4, equalSides: true },
    { name: 'rectangle', sides: 4, angles: 4, equalSides: false },
    { name: 'pentagon', sides: 5, angles: 5, equalSides: true },
    { name: 'hexagon', sides: 6, angles: 6, equalSides: true },
    { name: 'octagon', sides: 8, angles: 8, equalSides: true },
  ];
  let i = 0;
  for (const s of shapes) {
    out.push(mcNumeric('math-2-2d-shapes', 'math', '2', `How many angles does a ${s.name} have?`, s.angles, `A ${s.name} has ${s.angles} angles (the same as its number of sides).`, 'easy', ['shapes', s.name], i, 0));
    i++;
    out.push(tf('math-2-2d-shapes', 'math', '2', `A ${s.name} has ${s.sides} sides.`, true, `Yes — a ${s.name} has ${s.sides} sides.`, 'easy', ['shapes', s.name]));
    i++;
  }
  const sidesCount: Record<number, number> = {};
  for (const s of shapes) sidesCount[s.sides] = (sidesCount[s.sides] ?? 0) + 1;
  for (const s of shapes) {
    if (sidesCount[s.sides] !== 1) continue;
    const wrongShapes = shapes.filter((x) => x.name !== s.name).map((x) => x.name);
    out.push(mcChoice('math-2-2d-shapes', 'math', '2', `Which shape has exactly ${s.sides} sides and ${s.sides} angles?`, s.name, distractorsFor(0, 3).map((_, k) => wrongShapes[k % wrongShapes.length]!), `A ${s.name} has ${s.sides} sides and ${s.sides} angles.`, 'medium', ['shapes', s.name], i));
    i++;
  }
}

// math-2-partition-rectangles: rows x columns -> equal squares
{
  let i = 0;
  for (let rows = 1; rows <= 6; rows++) {
    for (let cols = 1; cols <= 6; cols++) {
      if (rows === 1 && cols === 1) continue;
      const total = rows * cols;
      out.push(mcNumeric('math-2-partition-rectangles', 'math', '2', `A rectangle is divided into ${rows} equal rows and ${cols} equal columns. How many equal-sized squares is it divided into?`, total, `${rows} rows × ${cols} columns = ${total} equal squares.`, total <= 9 ? 'easy' : 'medium', ['geometry', 'partition'], i, 0));
      i++;
    }
  }
}

// math-2-halves-thirds-fourths: naming equal parts of shapes
{
  const shapes = ['circle', 'square', 'rectangle', 'triangle'];
  const partNames: [number, string, string][] = [[2, 'halves', 'half'], [3, 'thirds', 'third'], [4, 'fourths', 'fourth']];
  let i = 0;
  for (const shape of shapes) {
    for (const [parts, pluralName, singularName] of partNames) {
      out.push(mcNumeric('math-2-halves-thirds-fourths', 'math', '2', `If a ${shape} is cut into ${pluralName}, how many equal parts does it have?`, parts, `${pluralName[0]!.toUpperCase()}${pluralName.slice(1)} means ${parts} equal parts.`, 'easy', ['fractions', pluralName], i, 1));
      i++;
      // Only 3 part-names are covered here, so the other 2 plus one clearly-
      // wrong filler ("fifth" — a real fraction word, just not one of the
      // three taught in this skill) makes a full set of 3 distractors.
      const wrongNames = [...partNames.filter(([p]) => p !== parts).map(([, , s]) => s), 'fifth'];
      out.push(mcChoice('math-2-halves-thirds-fourths', 'math', '2', `If you cut a ${shape} into ${parts} equal parts, what is each part called?`, singularName, wrongNames, `${parts} equal parts are each called a ${singularName}.`, 'medium', ['fractions', pluralName], i));
      i++;
    }
  }
  out.push(tf('math-2-halves-thirds-fourths', 'math', '2', 'If you cut a shape into 2 equal parts, each part is called a half.', true, 'Yes — 2 equal parts are called halves, and each one is a half.', 'easy', ['fractions', 'halves']));
  out.push(tf('math-2-halves-thirds-fourths', 'math', '2', 'A shape cut into 4 equal parts has thirds.', false, 'No — a shape cut into 4 equal parts has fourths, not thirds. Thirds come from cutting into 3 equal parts.', 'medium', ['fractions', 'fourths']));
  out.push(mcChoice('math-2-halves-thirds-fourths', 'math', '2', 'If you share a pizza equally between 3 friends, each friend gets:', 'A third', ['A half', 'A fourth', 'The whole pizza'], 'Splitting something into 3 equal parts means each part is a third.', 'medium', ['fractions', 'thirds', 'word-problem'], 0));
}

// ═══════════════════════════════════════════════════════════════════════
// GRADE 3
// ═══════════════════════════════════════════════════════════════════════

// math-3-multiply-facts: full 1-12 times tables, multiple phrasings
{
  let i = 0;
  for (let a = 1; a <= 12; a++) {
    for (let b = 1; b <= 12; b++) {
      const product = a * b;
      out.push(mcNumeric('math-3-multiply-facts', 'math', '3', `${a} × ${b} = ?`, product, `${a} × ${b} = ${product}.`, product <= 25 ? 'easy' : product <= 70 ? 'medium' : 'hard', ['multiplication', 'facts'], i, 0));
      i++;
    }
  }
  for (let a = 1; a <= 12; a++) {
    for (let b = 1; b <= 12; b += 2) {
      const product = a * b;
      out.push(mcNumeric('math-3-multiply-facts', 'math', '3', `What is ${a} groups of ${b}?`, product, `${a} groups of ${b} is ${a} × ${b} = ${product}.`, product <= 25 ? 'easy' : 'medium', ['multiplication', 'word-problem'], i, 0));
      i++;
    }
  }
}

// math-3-divide-facts: derived from the same times tables
{
  let i = 0;
  for (let a = 1; a <= 12; a++) {
    for (let b = 1; b <= 12; b++) {
      const dividend = a * b;
      out.push(mcNumeric('math-3-divide-facts', 'math', '3', `${dividend} ÷ ${a} = ?`, b, `${dividend} ÷ ${a} = ${b}, since ${a} × ${b} = ${dividend}.`, b <= 6 ? 'easy' : 'medium', ['division', 'facts'], i, 0));
      i++;
    }
  }
}

// math-3-fractions-unit: unit fractions and whole-number comparisons
{
  const denoms = GRADE_3_DENOMINATORS;
  let i = 0;
  for (const d of denoms) {
    out.push(mcChoice('math-3-fractions-unit', 'math', '3', `If a whole is divided into ${d} equal parts, what is the name for ONE of those parts?`, `1/${d}`, [`${d}/1`, `0/${d}`, `2/${d}`], `One part out of ${d} equal parts is written as 1/${d}.`, 'easy', ['fractions', 'unit-fractions'], i));
    i++;
    out.push(tf('math-3-fractions-unit', 'math', '3', `1/${d} means the whole is split into ${d} equal parts, and you have 1 of them.`, true, `Yes — 1/${d} means ${d} equal parts, with 1 part being described.`, 'easy', ['fractions', 'unit-fractions']));
    i++;
    const biggerSplit = denoms[(denoms.indexOf(d) + 2) % denoms.length]!;
    out.push(mcChoice('math-3-fractions-unit', 'math', '3', `Which is smaller: 1/${d} or 1/${biggerSplit}?`, `1/${Math.max(d, biggerSplit)}`, [`1/${Math.min(d, biggerSplit)}`, 'They are equal', 'Cannot tell'], `Splitting a whole into more equal parts makes each part smaller, so 1/${Math.max(d, biggerSplit)} is smaller than 1/${Math.min(d, biggerSplit)}.`, 'medium', ['fractions', 'unit-fractions', 'reasoning'], i));
    i++;
  }
  for (const d of denoms) {
    out.push(mcNumeric('math-3-fractions-unit', 'math', '3', `How many ${d === 1 ? '' : `1/${d}`} pieces does it take to make a whole, if a whole is split into ${d} equal parts?`, d, `It takes ${d} pieces of 1/${d} to make one whole.`, 'medium', ['fractions', 'unit-fractions'], i, 0));
    i++;
  }
}

// math-3-fractions-compare: same-denominator and same-numerator comparisons
{
  // Alternates which fraction comes first and whether the greater or the lesser is asked for,
  // so the answer's place in the prompt gives nothing away.
  const compare = (i: number, greater: string, lesser: string) => {
    const askGreater = Math.floor(i / 2) % 2 === 0;
    const [first, second] = i % 2 === 0 ? [lesser, greater] : [greater, lesser];
    return {
      askGreater,
      prompt: `Which fraction is ${askGreater ? 'greater' : 'less'}: ${first} or ${second}?`,
      answer: askGreater ? greater : lesser,
      wrongs: [askGreater ? lesser : greater, 'They are equal', 'Cannot tell'],
    };
  };
  let i = 0;
  for (const d of GRADE_3_DENOMINATORS) {
    for (let n1 = 1; n1 < d; n1++) {
      for (let n2 = n1 + 1; n2 < d; n2++) {
        const c = compare(i, `${n2}/${d}`, `${n1}/${d}`);
        const why = c.askGreater
          ? `the one with the bigger numerator is greater: ${n2}/${d} > ${n1}/${d}.`
          : `the one with the smaller numerator is less: ${n1}/${d} < ${n2}/${d}.`;
        out.push(mcChoice('math-3-fractions-compare', 'math', '3', c.prompt, c.answer, c.wrongs, `When fractions share the same denominator (${d}), ${why}`, 'medium', ['fractions', 'compare', 'same-denominator'], i));
        i++;
      }
    }
  }
  i = 0;
  for (let num = 1; num <= 5; num++) {
    const pairs: [number, number][] = [[2, 3], [2, 4], [2, 6], [2, 8], [3, 4], [3, 6], [3, 8], [4, 6], [4, 8], [6, 8]];
    for (const [dSmall, dBig] of pairs) {
      if (num >= dSmall) continue;
      const c = compare(i, `${num}/${dSmall}`, `${num}/${dBig}`);
      const why = c.askGreater
        ? `the one with the SMALLER denominator is greater, because the whole is split into fewer, bigger pieces: ${num}/${dSmall} > ${num}/${dBig}.`
        : `the one with the BIGGER denominator is less, because the whole is split into more, smaller pieces: ${num}/${dBig} < ${num}/${dSmall}.`;
      out.push(mcChoice('math-3-fractions-compare', 'math', '3', c.prompt, c.answer, c.wrongs, `When fractions share the same numerator (${num}), ${why}`, 'hard', ['fractions', 'compare', 'same-numerator', 'advanced'], i));
      i++;
    }
  }
}

// math-3-area: rectangle area = length x width
{
  let i = 0;
  for (let l = 1; l <= 20; l++) {
    for (let w = 1; w <= 20; w++) {
      const area = l * w;
      out.push(mcNumeric('math-3-area', 'math', '3', `A rectangle is ${l} units long and ${w} units wide. What is its area?`, area, `Area = length × width = ${l} × ${w} = ${area} square units.`, area <= 50 ? 'easy' : area <= 200 ? 'medium' : 'hard', ['area', 'rectangles'], i, 0));
      i++;
    }
  }
}

// math-3-perimeter: rectangle perimeter = 2(l+w)
{
  let i = 0;
  for (let l = 1; l <= 20; l++) {
    for (let w = 1; w <= 20; w++) {
      const perimeter = 2 * (l + w);
      out.push(mcNumeric('math-3-perimeter', 'math', '3', `A rectangle is ${l} units long and ${w} units wide. What is its perimeter?`, perimeter, `Perimeter = 2 × (length + width) = 2 × (${l} + ${w}) = ${perimeter} units.`, perimeter <= 40 ? 'easy' : 'medium', ['perimeter', 'rectangles'], i, 0));
      i++;
    }
  }
}

// math-3-round-numbers: round to nearest 10 and nearest 100
{
  let i = 0;
  const cap = 150;
  for (let n = 1; n <= 998 && i < cap; n += 7) {
    const rounded10 = Math.round(n / 10) * 10;
    out.push(mcNumeric('math-3-round-numbers', 'math', '3', `Round ${n} to the nearest 10.`, rounded10, `${n} rounds to ${rounded10} (look at the ones digit: ${n % 10} ${n % 10 >= 5 ? 'rounds up' : 'rounds down'}).`, 'easy', ['rounding', 'nearest-10'], i, 0));
    i++;
  }
  i = 0;
  for (let n = 1; n <= 998 && i < cap; n += 7) {
    const rounded100 = Math.round(n / 100) * 100;
    out.push(mcNumeric('math-3-round-numbers', 'math', '3', `Round ${n} to the nearest 100.`, rounded100, `${n} rounds to ${rounded100} (look at the tens digit: ${Math.floor(n / 10) % 10} ${Math.floor(n / 10) % 10 >= 5 ? 'rounds up' : 'rounds down'}).`, 'medium', ['rounding', 'nearest-100'], i, 0));
    i++;
  }
}

// math-3-multiply-multiples-10: single digit x multiples of 10
{
  let i = 0;
  for (let a = 1; a <= 9; a++) {
    for (let b = 20; b <= 90; b += 10) { // b=10 already covered by math-3-multiply-facts' 1-12 times table
      const product = a * b;
      out.push(mcNumeric('math-3-multiply-multiples-10', 'math', '3', `${a} × ${b} = ?`, product, `${a} × ${b} = ${a} × ${b / 10} × 10 = ${a * (b / 10)} × 10 = ${product}.`, product <= 200 ? 'easy' : 'medium', ['multiplication', 'multiples-of-10'], i, 0));
      i++;
    }
  }
}

// math-3-tell-time-minute: exact-minute reading
{
  let i = 0;
  for (let h = 1; h <= 12; h++) {
    for (let m = 0; m < 60; m++) {
      const display = `${h}:${String(m).padStart(2, '0')}`;
      const nextHour = h === 12 ? 1 : h + 1;
      out.push(mcChoice('math-3-tell-time-minute', 'math', '3', `A clock shows the hour hand near ${h} and the minute hand pointing to the mark for ${m} minutes. What time is it?`, display, [`${h}:${String((m + 1) % 60).padStart(2, '0')}`, `${nextHour}:${String(m).padStart(2, '0')}`, `${h}:${String((m + 7) % 60).padStart(2, '0')}`], `${m} minutes past the hour means the time is ${display}.`, m % 15 === 0 ? 'easy' : 'medium', ['time', 'analog-clock', 'minute'], i));
      i++;
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════
// GRADE 4
// ═══════════════════════════════════════════════════════════════════════

// math-4-multiply-multidigit
{
  let i = 0;
  const cap = 300;
  for (let a = 11; a <= 99 && i < cap; a++) {
    for (let b = 2; b <= 99 && i < cap; b++) {
      if ((a + b) % 11 !== 0) continue;
      const product = a * b;
      out.push(
        mcNumeric(
          'math-4-multiply-multidigit', 'math', '4',
          `${a} × ${b} = ?`, product,
          `${a} × ${b} = (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}) = ${Math.floor(a / 10) * 10 * b} + ${(a % 10) * b} = ${product}.`,
          product < 200 ? 'medium' : 'hard', ['multiplication', 'multi-digit'], i
        )
      );
      i++;
    }
  }
}

// math-4-divide-multidigit
{
  let i = 0;
  const cap = 300;
  for (let d = 2; d <= 12 && i < cap; d++) {
    for (let q = 11; q <= 200 && i < cap; q++) {
      if ((d + q) % 3 !== 0) continue;
      const dividend = d * q;
      out.push(
        mcNumeric(
          'math-4-divide-multidigit', 'math', '4',
          `${dividend} ÷ ${d} = ?`, q,
          `${dividend} ÷ ${d} = ${q}, since ${d} × ${q} = ${dividend}.`,
          q < 30 ? 'medium' : 'hard', ['division', 'multi-digit'], i
        )
      );
      i++;
    }
  }
}

// math-4-fractions-equivalent
{
  let i = 0;
  const proper = (den: number, nums: number[]) => nums.filter((n) => n > 0 && n < den).map((n): [number, number] => [n, den]);
  for (const b of GRADE_4_DENOMINATORS) {
    for (let a = 1; a < b; a++) {
      if (gcd(a, b) !== 1) continue;
      for (const nb of GRADE_4_DENOMINATORS) {
        if (nb <= b || nb % b !== 0) continue;
        const k = nb / b;
        const na = a * k;
        // Every choice has the denominator asked for, so only the numerator tells them apart.
        const up = fractionDistractors(na, nb, proper(nb, [a, a + nb - b, na + 1, na - 1]));
        out.push(
          mcChoice(
            'math-4-fractions-equivalent', 'math', '4',
            `Which fraction, with a denominator of ${nb}, is equivalent to ${a}/${b}?`, `${na}/${nb}`, up,
            `${a}/${b} = ${na}/${nb}. Multiply both the numerator and denominator by ${k}: ${a}×${k}=${na}, ${b}×${k}=${nb}.`,
            'medium', ['fractions', 'equivalent'], i
          )
        );
        i++;
        // Halves and thirds have too few proper fractions to make three wrong choices.
        if (b < 4) continue;
        const down = fractionDistractors(a, b, proper(b, [na, na - (nb - b), a + 1, a - 1]));
        out.push(
          mcChoice(
            'math-4-fractions-equivalent', 'math', '4',
            `Which fraction, with a denominator of ${b}, is equivalent to ${na}/${nb}?`, `${a}/${b}`, down,
            `${na}/${nb} = ${a}/${b}. Divide both the numerator and denominator by ${k}: ${na}÷${k}=${a}, ${nb}÷${k}=${b}.`,
            'medium', ['fractions', 'equivalent'], i
          )
        );
        i++;
      }
    }
  }
}

// math-4-fractions-add-sub
{
  let i = 0;
  const denoms = GRADE_4_DENOMINATORS.filter((d) => d !== 100);
  for (const d of denoms) {
    for (let a = 1; a < d; a++) {
      // a <= b, because b/d + a/d would only repeat a/d + b/d; sums stay below one whole (our choice).
      for (let b = a; a + b < d; b++) {
        const sum = a + b;
        out.push(
          mcChoice(
            'math-4-fractions-add-sub', 'math', '4',
            `${a}/${d} + ${b}/${d} = ?`, `${sum}/${d}`,
            [`${sum}/${d * 2}`, `${sum + 1}/${d}`, `${sum - 1}/${d}`],
            `${a}/${d} + ${b}/${d} = ${sum}/${d}. Add the numerators, keep the denominator.`,
            'medium', ['fractions', 'addition', 'like-denominators'], i
          )
        );
        i++;
      }
    }
  }
  i = 0;
  for (const d of denoms) {
    for (let a = 2; a < d; a++) {
      for (let b = 1; b < a; b++) {
        const diff = a - b;
        out.push(
          mcChoice(
            'math-4-fractions-add-sub', 'math', '4',
            `${a}/${d} - ${b}/${d} = ?`, `${diff}/${d}`,
            [`${a + b}/${d}`, `${diff + 1}/${d}`, `${diff - 1}/${d}`],
            `${a}/${d} - ${b}/${d} = ${diff}/${d}. Subtract the numerators, keep the denominator.`,
            'medium', ['fractions', 'subtraction', 'like-denominators'], i
          )
        );
        i++;
      }
    }
  }
}

// math-4-decimals-intro: tenths and hundredths
{
  let i = 0;
  const cap = 50;
  for (let n = 1; n <= 9 && i < cap; n++) {
    const decimal = `0.${n}`;
    out.push(
      mcChoice(
        'math-4-decimals-intro', 'math', '4',
        `Write ${n}/10 as a decimal.`, decimal,
        [`${n}.0`, `0.0${n}`, `${n}0.0`],
        `${n}/10 means ${n} tenths, written as ${decimal}.`,
        'medium', ['decimals', 'fractions'], i
      )
    );
    i++;
    const other = 10 - n;
    if (other !== n) {
      const greater = n > other ? `0.${n}` : `0.${other}`;
      out.push(
        mcChoice(
          'math-4-decimals-intro', 'math', '4',
          `Which is greater: 0.${n} or 0.${other}?`, greater,
          [n > other ? `0.${other}` : `0.${n}`, 'They are equal', 'Cannot tell'],
          `${greater} has more tenths, so it is greater.`,
          'easy', ['decimals', 'compare'], i
        )
      );
      i++;
    }
  }
  for (let n = 10; n <= 95 && i < cap; n += 3) {
    const decimal = `0.${String(n).padStart(2, '0')}`;
    out.push(
      mcChoice(
        'math-4-decimals-intro', 'math', '4',
        `Write ${n}/100 as a decimal.`, decimal,
        [`${n}.0`, `${Math.floor(n / 10)}.${n % 10}`, `0.0${n}`],
        `${n}/100 means ${n} hundredths, written as ${decimal}.`,
        'medium', ['decimals', 'fractions', 'hundredths'], i
      )
    );
    i++;
  }
}

// math-4-angles: many degree values across all four classifications
{
  let i = 0;
  const cap = 36;
  const degrees: number[] = [
    5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90,
    95, 100, 105, 110, 115, 120, 125, 130, 135, 140, 145, 150, 155, 160, 165, 170, 175, 180,
  ];
  const classify = (deg: number): string => (deg < 90 ? 'Acute' : deg === 90 ? 'Right' : deg < 180 ? 'Obtuse' : 'Straight');
  const allTypes = ['Acute', 'Right', 'Obtuse', 'Straight'];
  for (const deg of degrees) {
    if (i >= cap) break;
    const type = classify(deg);
    out.push(
      mcChoice(
        'math-4-angles', 'math', '4',
        `What type of angle measures ${deg}°?`, type,
        allTypes.filter((t) => t !== type),
        deg < 90 ? `${deg}° is less than 90°, so it is acute.`
          : deg === 90 ? `${deg}° is exactly 90°, so it is a right angle.`
          : deg < 180 ? `${deg}° is between 90° and 180°, so it is obtuse.`
          : `${deg}° is exactly 180°, forming a straight line.`,
        'medium', ['geometry', 'angles'], i
      )
    );
    i++;
  }
}

// math-4-factors-multiples: factors AND multiples, across many targets
{
  let i = 0;
  const cap = 40;
  const targets = [12, 14, 15, 16, 18, 20, 21, 22, 24, 26, 27, 28, 30, 32, 33, 34, 35, 36, 40, 42];
  for (const n of targets) {
    if (i >= cap) break;
    const candidates = [2, 3, 4, 5, 6, 7, 8, 9].filter((c) => c !== n);
    const factorsOfN = candidates.filter((c) => n % c === 0).slice(0, 2);
    const nonFactors = candidates.filter((c) => n % c !== 0).slice(0, 2);
    if (factorsOfN.length === 2 && nonFactors.length === 2) {
      const options = [...factorsOfN, ...nonFactors];
      const correctIndices = options.map((o, idx) => (n % o === 0 ? idx : -1)).filter((x) => x >= 0);
      out.push(
        ms(
          'math-4-factors-multiples', 'math', '4',
          `Which of these are factors of ${n}? Select all that apply.`,
          options.map(String), correctIndices,
          `${factorsOfN.map((f) => `${n} ÷ ${f} = ${n / f}`).join('. ')}. (${nonFactors.join(' and ')} do not divide ${n} evenly.)`,
          'medium', ['factors']
        )
      );
      i++;
    }
    if (i >= cap) break;
    const multiplesOfN = [n * 2, n * 3].map(String);
    const nonMultiples = [n * 2 + 1, n * 3 - 1].filter((v) => v % n !== 0).map(String).slice(0, 2);
    if (nonMultiples.length === 2) {
      const options = [...multiplesOfN, ...nonMultiples];
      const correctIndices = options.map((o, idx) => (parseInt(o, 10) % n === 0 ? idx : -1)).filter((x) => x >= 0);
      out.push(
        ms(
          'math-4-factors-multiples', 'math', '4',
          `Which of these are multiples of ${n}? Select all that apply.`,
          options, correctIndices,
          `${multiplesOfN.join(' and ')} are both multiples of ${n}. (${nonMultiples.join(' and ')} are not evenly divisible by ${n}.)`,
          'medium', ['multiples']
        )
      );
      i++;
    }
  }
}

// math-4-lines-shapes: more true/false geometry facts
{
  const facts: [string, boolean][] = [
    ['A rectangle has 4 right angles.', true],
    ['A triangle can have two right angles.', false],
    ['All squares are rectangles.', true],
    ['All rectangles are squares.', false],
    ['A ray has two endpoints.', false],
    ['Perpendicular lines meet at a 90° angle.', true],
    ['A line segment has exactly two endpoints.', true],
    ['Two parallel lines will eventually cross if extended far enough.', false],
    ['A square has 4 sides of equal length.', true],
    ['An acute angle can measure 95°.', false],
    ['Every rectangle has two pairs of parallel sides.', true],
    ['A ray extends forever in both directions.', false],
    ['A line extends forever in both directions.', true],
    ['An obtuse angle can measure 170°.', true],
    ['A trapezoid has at least one pair of parallel sides.', true],
    ['All four-sided shapes are rectangles.', false],
    ['A right angle measures 90°.', true],
    ['Two intersecting lines are also perpendicular.', false],
    ['A square is always a rhombus.', true],
    ['Every quadrilateral has 4 right angles.', false],
  ];
  const WHY: Record<string, string> = {
    'A rectangle has 4 right angles.': 'Every rectangle has four right angles; that is part of what makes it a rectangle.',
    'A triangle can have two right angles.': 'Two right angles already add up to 180°, the total for a whole triangle, leaving nothing for a third angle.',
    'All squares are rectangles.': 'A square has four right angles, so it fits the definition of a rectangle: a rectangle whose sides are all equal.',
    'All rectangles are squares.': 'A rectangle needs four right angles but not equal sides, so a long, thin rectangle is not a square.',
    'A ray has two endpoints.': 'A ray has one endpoint and goes on forever in one direction. A line segment is the one with two endpoints.',
    'Perpendicular lines meet at a 90° angle.': 'Perpendicular lines cross to form right angles, which measure 90°.',
    'A line segment has exactly two endpoints.': 'A line segment is the part of a line between two endpoints.',
    'Two parallel lines will eventually cross if extended far enough.': 'Parallel lines stay the same distance apart, so they do not cross however far they go.',
    'A square has 4 sides of equal length.': 'All four sides of a square are the same length, and all four angles are right angles.',
    'An acute angle can measure 95°.': 'An acute angle is less than 90°. An angle of 95° is obtuse.',
    'Every rectangle has two pairs of parallel sides.': 'Opposite sides of a rectangle are parallel, so it has two pairs of parallel sides.',
    'A ray extends forever in both directions.': 'A ray starts at an endpoint and goes on in one direction. A line is what goes on in both directions.',
    'A line extends forever in both directions.': 'A line has no endpoints, so it goes on in both directions without end.',
    'An obtuse angle can measure 170°.': 'An obtuse angle is more than 90° and less than 180°, so 170° is obtuse.',
    'A trapezoid has at least one pair of parallel sides.': 'Every trapezoid has a pair of parallel sides. Some books also count shapes with two pairs as trapezoids.',
    'All four-sided shapes are rectangles.': 'Four-sided shapes are quadrilaterals. Many, like most trapezoids, have no right angles, so they are not rectangles.',
    'A right angle measures 90°.': 'A right angle is exactly 90°, like the corner of a sheet of paper.',
    'Two intersecting lines are also perpendicular.': 'Intersecting lines cross each other, but they are perpendicular just when they cross at a 90° angle.',
    'A square is always a rhombus.': 'A rhombus has four equal sides, and so does every square, so every square is a rhombus.',
    'Every quadrilateral has 4 right angles.': 'A quadrilateral just needs four sides. Many, like trapezoids, have angles that are not right angles.',
  };
  for (const [statement, isTrue] of facts) {
    out.push(
      tf(
        'math-4-lines-shapes', 'math', '4', statement, isTrue,
        WHY[statement]!,
        'medium', ['geometry', 'vocabulary']
      )
    );
  }
}

// math-4-round-compare: rounding across many numbers/places, plus comparisons
{
  let i = 0;
  const cap = 300;
  for (let n = 1001; n <= 98999 && i < cap; n += 7) {
    if ((n) % 13 >= 3) continue;
    const place = i % 3 === 0 ? 10 : i % 3 === 1 ? 100 : 1000;
    const rounded = Math.round(n / place) * place;
    out.push(
      mcNumeric(
        'math-4-round-compare', 'math', '4',
        `Round ${n.toLocaleString()} to the nearest ${place}.`, rounded,
        `Looking at the digit to the right of the ${place === 10 ? 'tens' : place === 100 ? 'hundreds' : 'thousands'} place determines whether to round up or down. ${n.toLocaleString()} rounds to ${rounded.toLocaleString()}.`,
        'medium', ['rounding', 'place-value'], i, 0
      )
    );
    i++;
  }
  i = 0;
  for (let x = 10000; x <= 99000 && i < cap; x += 13) {
    for (let y = 10000; y <= 99000 && i < cap; y += 211) {
      if (x === y) continue;
      if ((x + y) % 17 !== 0) continue;
      const greater = Math.max(x, y);
      const lesser = Math.min(x, y);
      out.push(
        mcChoice(
          'math-4-round-compare', 'math', '4',
          `Which symbol makes this true? ${x.toLocaleString()} ___ ${y.toLocaleString()}`, x < y ? '<' : '>',
          [x < y ? '>' : '<', '=', '≠'],
          `${greater.toLocaleString()} is greater than ${lesser.toLocaleString()}.`,
          'medium', ['compare', 'place-value'], i
        )
      );
      i++;
    }
  }
}

// math-4-area-perimeter: many rectangle dimensions
{
  let i = 0;
  const cap = 300;
  for (let l = 3; l <= 40 && i < cap; l++) {
    for (let w = 2; w <= 40 && i < cap; w++) {
      if (w === l) continue;
      if ((l + w) % 3 !== 0) continue;
      if (i % 2 === 0) {
        const area = l * w;
        out.push(
          mcNumeric(
            'math-4-area-perimeter', 'math', '4',
            `A rectangle is ${l} cm long and ${w} cm wide. What is its area?`, area,
            `Area = length × width = ${l} × ${w} = ${area} cm².`,
            'medium', ['area', 'formula'], i
          )
        );
      } else {
        const perimeter = 2 * (l + w);
        out.push(
          mcNumeric(
            'math-4-area-perimeter', 'math', '4',
            `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter?`, perimeter,
            `Perimeter = 2 × (length + width) = 2 × (${l} + ${w}) = ${perimeter} cm.`,
            'medium', ['perimeter', 'formula'], i
          )
        );
      }
      i++;
    }
  }
}

// math-4-patterns: many start/step/direction combinations
{
  let i = 0;
  const cap = 32;
  const steps = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 20, 25];
  for (const step of steps) {
    for (const op of ['add', 'sub'] as const) {
      if (i >= cap) break;
      const start = op === 'add' ? 1 + step : 80 + step * 2;
      const terms = [start];
      for (let k = 0; k < 4; k++) terms.push(op === 'add' ? terms[terms.length - 1]! + step : terms[terms.length - 1]! - step);
      const shown = terms.slice(0, 4).join(', ');
      const next = terms[4];
      out.push(
        mcNumeric(
          'math-4-patterns', 'math', '4',
          `What is the next number in this pattern? ${shown}, ___`, next!,
          `The rule is "${op === 'add' ? 'add' : 'subtract'} ${step}" each time. ${terms[3]} ${op === 'add' ? '+' : '-'} ${step} = ${next}.`,
          'medium', ['patterns', 'rules'], i, 0
        )
      );
      i++;
    }
  }
}

// math-4-measurement-units: many conversions
{
  const conversions: [number, string, number, string][] = [
    [3, 'feet', 36, 'inches'], [5, 'feet', 60, 'inches'], [2, 'yards', 6, 'feet'],
    [4, 'pounds', 64, 'ounces'], [3, 'hours', 180, 'minutes'], [2, 'days', 48, 'hours'],
    [5, 'kilograms', 5000, 'grams'], [6, 'feet', 72, 'inches'], [4, 'yards', 12, 'feet'], [2, 'pounds', 32, 'ounces'],
    [7, 'feet', 84, 'inches'], [4, 'hours', 240, 'minutes'], [3, 'days', 72, 'hours'], [8, 'pounds', 128, 'ounces'],
    [5, 'yards', 15, 'feet'], [10, 'kilograms', 10000, 'grams'], [6, 'hours', 360, 'minutes'], [9, 'feet', 108, 'inches'],
    [3, 'pounds', 48, 'ounces'], [6, 'yards', 18, 'feet'],
    [11, 'feet', 132, 'inches'], [12, 'feet', 144, 'inches'], [5, 'hours', 300, 'minutes'],
    [7, 'pounds', 112, 'ounces'], [8, 'yards', 24, 'feet'], [7, 'kilograms', 7000, 'grams'],
    [9, 'pounds', 144, 'ounces'], [5, 'days', 120, 'hours'], [10, 'feet', 120, 'inches'],
    [4, 'days', 96, 'hours'], [9, 'kilograms', 9000, 'grams'], [10, 'yards', 30, 'feet'],
  ];
  let i = 0;
  const cap = 42;
  for (const [n, fromUnit, result, toUnit] of conversions) {
    if (i >= cap) break;
    out.push(
      mcNumeric(
        'math-4-measurement-units', 'math', '4',
        `How many ${toUnit} are in ${n} ${fromUnit}?`, result,
        `${n} ${fromUnit} = ${result} ${toUnit}.`,
        'medium', ['units', 'conversion'], i
      )
    );
    i++;
  }
}

// math-4-add-subtract-multidigit: many 4-digit pairs
{
  let i = 0;
  const cap = 300;
  for (let a = 1000; a <= 9800 && i < cap; a += 7) {
    for (let b = 1000; b <= 9800 && i < cap; b += 37) {
      if ((a + b) % 97 !== 0) continue;
      if (i % 2 === 0) {
        const sum = a + b;
        out.push(
          mcNumeric(
            'math-4-add-subtract-multidigit', 'math', '4',
            `${a.toLocaleString()} + ${b.toLocaleString()} = ?`, sum,
            `${a.toLocaleString()} + ${b.toLocaleString()} = ${sum.toLocaleString()}.`,
            'hard', ['addition', 'multi-digit'], i
          )
        );
      } else {
        const big = Math.max(a, b);
        const small = Math.min(a, b);
        const diff = big - small;
        if (diff === 0) continue;
        out.push(
          mcNumeric(
            'math-4-add-subtract-multidigit', 'math', '4',
            `${big.toLocaleString()} - ${small.toLocaleString()} = ?`, diff,
            `${big.toLocaleString()} - ${small.toLocaleString()} = ${diff.toLocaleString()}.`,
            'hard', ['subtraction', 'multi-digit'], i
          )
        );
      }
      i++;
    }
  }
}

// math-4-multiplicative-comparison: names x items x multipliers
{
  const names = [
    'Dana', 'Caleb', 'Priya', 'Owen', 'Ivy', 'Max', 'Nora', 'Eli', 'Tara', 'Gus', 'Wendy', 'Cole',
    'Rosa', 'Blake', 'Simone', 'Victor', 'Hazel', 'Dmitri', 'Ayesha', 'Logan', 'Camille', 'Jonah', 'Freya', 'Marcus',
  ];
  const items = [
    'stickers', 'baseball cards', 'seashells', 'marbles', 'pencils', 'trading cards', 'buttons', 'coins', 'beads', 'stamps', 'postcards', 'erasers',
    'ribbons', 'magnets', 'keychains', 'bookmarks', 'figurines', 'bottle caps', 'puzzle pieces', 'rocks', 'leaves', 'shells', 'badges', 'tickets',
  ];
  let i = 0;
  const cap = 24;
  for (let idx = 0; idx < names.length && i < cap; idx++) {
    const name = names[idx]!;
    const item = items[idx]!;
    const base = 3 + (idx % 8);
    const multiplier = 2 + (idx % 6);
    const result = base * multiplier;
    out.push(
      mcNumeric(
        'math-4-multiplicative-comparison', 'math', '4',
        `${name} has ${base} ${item}. ${name}'s friend has ${multiplier} times as many. How many ${item} does the friend have?`, result,
        `${multiplier} times as many as ${base} is ${multiplier} × ${base} = ${result}.`,
        'medium', ['multiplicative-comparison', 'multiplication'], i
      )
    );
    i++;
  }
}

// math-4-fractions-multiply-whole: many whole x fraction combinations
{
  let i = 0;
  for (let whole = 2; whole <= 9; whole++) {
    for (const denominator of GRADE_4_DENOMINATORS.filter((d) => d !== 100)) {
      const numerator = 1 + (whole % 3);
      if (numerator >= denominator || (denominator % numerator === 0 && numerator > 1)) continue;
      const productNum = whole * numerator;
      out.push(
        mcChoice(
          'math-4-fractions-multiply-whole', 'math', '4',
          `${whole} × ${numerator}/${denominator} = ?`, `${productNum}/${denominator}`,
          [`${productNum}/${denominator * whole}`, `${whole + numerator}/${denominator}`, `${numerator}/${denominator * whole}`],
          `${whole} × ${numerator}/${denominator} = (${whole}×${numerator})/${denominator} = ${productNum}/${denominator}.`,
          'medium', ['fractions', 'multiplication'], i
        )
      );
      i++;
    }
  }
}

// math-4-symmetry: regular shapes plus irregular counter-examples
{
  const shapes: [string, number][] = [
    ['equilateral triangle', 3], ['square', 4], ['regular pentagon', 5], ['regular hexagon', 6],
    ['regular octagon', 8], ['non-square rectangle', 2], ['regular nonagon', 9], ['regular decagon', 10],
    ['isosceles triangle (not equilateral)', 1], ['scalene triangle', 0], ['parallelogram (not a rectangle)', 0], ['rhombus (not a square)', 2],
    ['regular heptagon', 7], ['regular dodecagon', 12], ['kite (not a rhombus)', 1], ['isosceles trapezoid', 1],
  ];
  let i = 0;
  for (const [name, lines] of shapes) {
    out.push(
      mcNumeric(
        'math-4-symmetry', 'math', '4',
        `How many lines of symmetry does a ${name} have?`, lines,
        `A ${name} has ${lines} line${lines === 1 ? '' : 's'} of symmetry.`,
        'medium', ['geometry', 'symmetry'], i, 0
      )
    );
    i++;
  }
}

// ═══════════════════════════════════════════════════════════════════════
// GRADE 5
// ═══════════════════════════════════════════════════════════════════════

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function simplifyFraction(num: number, den: number): [number, number] {
  const g = gcd(Math.abs(num), Math.abs(den));
  return g === 0 ? [num, den] : [num / g, den / g];
}

// math-5-fractions-multiply
{
  let i = 0;
  const denoms = [2, 3, 4, 5, 6, 8, 10, 12];
  for (const d1 of denoms) {
    for (let n1 = 1; n1 < d1; n1++) {
      for (const d2 of denoms) {
        for (let n2 = 1; n2 < d2; n2++) {
          if ((n1 + d1 + n2 + d2) % 5 !== 0) continue; // sample the huge combinatorial grid
          const [simpNum, simpDen] = simplifyFraction(n1 * n2, d1 * d2);
          const correct = simpDen === 1 ? `${simpNum}` : `${simpNum}/${simpDen}`;
          out.push(mcChoice(
            'math-5-fractions-multiply', 'math', '5',
            `${n1}/${d1} × ${n2}/${d2} = ?`, correct,
            fractionDistractors(simpNum, simpDen, [[n1 * d2, d1 * n2], [n1 + n2, d1 + d2], [simpNum + 1, simpDen]]),
            `${n1}/${d1} × ${n2}/${d2} = ${n1 * n2}/${d1 * d2}, which simplifies to ${correct}.`,
            'medium', ['fractions', 'multiply'], i
          ));
          i++;
        }
      }
    }
  }
}

// math-5-fractions-divide (5.NF.B.7) has runtime families only
// (apps/api/src/families/math-5-stored-skills.ts). Its old fraction-by-fraction
// questions are grade 6 (6.NS.A.1), which math-6-divide-fractions covers.

// math-5-decimals-operations: add, subtract, multiply with decimals
{
  let i = 0;
  for (let a10 = 1; a10 <= 99; a10++) {
    for (let b10 = 1; b10 <= 99; b10 += 7) {
      if ((a10 + b10) % 4 !== 0) continue;
      const a = a10 / 10;
      const b = b10 / 10;
      const op = i % 3;
      if (op === 0) {
        const sum = Math.round((a + b) * 100) / 100;
        out.push(mcNumeric('math-5-decimals-operations', 'math', '5', `${a} + ${b} = ?`, sum, `${a} + ${b} = ${sum}.`, 'medium', ['decimals', 'addition'], i, -10));
      } else if (op === 1) {
        const diff = Math.round((Math.max(a, b) - Math.min(a, b)) * 100) / 100;
        out.push(mcNumeric('math-5-decimals-operations', 'math', '5', `${Math.max(a, b)} - ${Math.min(a, b)} = ?`, diff, `${Math.max(a, b)} - ${Math.min(a, b)} = ${diff}.`, 'medium', ['decimals', 'subtraction'], i, -10));
      } else {
        const product = Math.round(a * b * 100) / 100;
        out.push(mcNumeric('math-5-decimals-operations', 'math', '5', `${a} × ${b} = ?`, product, `${a} × ${b} = ${product}.`, 'hard', ['decimals', 'multiplication'], i, -10));
      }
      i++;
    }
  }
}

// math-5-volume: rectangular prism volume = l x w x h
{
  let i = 0;
  for (let l = 1; l <= 10; l++) {
    for (let w = 1; w <= 10; w++) {
      for (let h = 1; h <= 10; h++) {
        if ((l + w + h) % 3 !== 0) continue; // sample the 1000-combo grid
        const volume = l * w * h;
        out.push(mcNumeric('math-5-volume', 'math', '5', `A rectangular box is ${l} unit${l === 1 ? '' : 's'} long, ${w} unit${w === 1 ? '' : 's'} wide, and ${h} unit${h === 1 ? '' : 's'} tall. What is its volume?`, volume, `Volume = length × width × height = ${l} × ${w} × ${h} = ${volume} cubic units.`, volume <= 60 ? 'easy' : volume <= 300 ? 'medium' : 'hard', ['volume', 'rectangular-prism'], i, 0));
        i++;
      }
    }
  }
}

// math-5-coordinate-plane (5.G.A.1, 5.G.A.2): first quadrant only, per the
// standard. Negative coordinates and quadrants are grade 6
// (math-6-negative-numbers). Spec: content/specs/math/5/G.md.
{
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const units = (n: number) => count(n, 'unit');
  const pt = (x: number, y: number) => `(${x}, ${y})`;
  let i = 0;
  for (let x = 1; x <= 10; x++) {
    for (let y = 1; y <= 10; y++) {
      if (x === y) continue;
      const fromOrigin = (x + y) % 2 === 0;
      out.push(mcChoice(
        'math-5-coordinate-plane', 'math', '5',
        fromOrigin
          ? `Start at the origin. Move ${units(x)} right and ${units(y)} up. What are the coordinates of the point you reach?`
          : `Point P is ${units(x)} to the right of the y-axis and ${units(y)} above the x-axis. What are its coordinates?`,
        pt(x, y), [pt(y, x), pt(x + 1, y), pt(x, y + 1)],
        fromOrigin
          ? `The first coordinate is the distance right from the origin and the second is the distance up, so the point is ${pt(x, y)}.`
          : `The distance from the y-axis is the x-coordinate, and the distance from the x-axis is the y-coordinate, so P is ${pt(x, y)}.`,
        'easy', ['coordinate-plane', 'ordered-pairs'], i
      ));
      i++;
    }
  }
  for (let x = 1; x <= 10; x++) {
    for (let y = 1; y <= 10; y++) {
      // Keeps the swapped, added and subtracted distances distinct from the answer.
      if (x === y || x === 2 * y || y === 2 * x || (x + y) % 3 !== 0) continue;
      for (const above of [true, false]) {
        const answer = above ? y : x;
        out.push(mcChoice(
          'math-5-coordinate-plane', 'math', '5',
          `Point Q is at ${pt(x, y)}. How far is it ${above ? 'above the x-axis' : 'to the right of the y-axis'}?`,
          units(answer), [units(above ? x : y), units(x + y), units(Math.abs(x - y))],
          above
            ? `The second coordinate, ${y}, is the distance up from the x-axis.`
            : `The first coordinate, ${x}, is the distance to the right of the y-axis.`,
          'easy', ['coordinate-plane', 'ordered-pairs'], i
        ));
        i++;
      }
    }
  }
  const stories: { intro: string; xAxis: string; yAxis: string; xFirst: (x: number, y: number) => string; yFirst: (x: number, y: number) => string }[] = [
    {
      intro: 'A graph shows how tall a sunflower grew.', xAxis: 'weeks', yAxis: 'height in centimeters',
      xFirst: (x, y) => `after ${count(x, 'week')} the sunflower was ${count(y, 'centimeter')} tall`,
      yFirst: (x, y) => `the sunflower was ${count(y, 'centimeter')} tall after ${count(x, 'week')}`,
    },
    {
      intro: 'A graph shows how much money Maya saved.', xAxis: 'weeks', yAxis: 'dollars saved',
      xFirst: (x, y) => `after ${count(x, 'week')} Maya had saved ${count(y, 'dollar')}`,
      yFirst: (x, y) => `Maya had saved ${count(y, 'dollar')} after ${count(x, 'week')}`,
    },
    {
      intro: 'A graph shows how many chapters Leo read.', xAxis: 'days', yAxis: 'chapters read',
      xFirst: (x, y) => `in ${count(x, 'day')} Leo read ${count(y, 'chapter')}`,
      yFirst: (x, y) => `Leo read ${count(y, 'chapter')} in ${count(x, 'day')}`,
    },
    {
      intro: 'A town map has City Hall at the origin.', xAxis: 'blocks east', yAxis: 'blocks north',
      xFirst: (x, y) => `the park is ${count(x, 'block')} east and ${count(y, 'block')} north of City Hall`,
      yFirst: (x, y) => `the park is ${count(y, 'block')} north and ${count(x, 'block')} east of City Hall`,
    },
  ];
  stories.forEach((s, si) => {
    for (let x = 1; x <= 10; x++) {
      for (let y = 1; y <= 10; y++) {
        if (x === y || (3 * x + y + si) % 6 !== 0) continue;
        const fact = (x + si) % 2 === 0 ? s.yFirst(x, y) : s.xFirst(x, y);
        out.push(mcChoice(
          'math-5-coordinate-plane', 'math', '5',
          `${s.intro} The x-axis shows ${s.xAxis}, and the y-axis shows ${s.yAxis}. Which point shows that ${fact}?`,
          pt(x, y), [pt(y, x), pt(x + 1, y), pt(x, y + 1)],
          `The x-axis shows ${s.xAxis}, so ${x} comes first. The y-axis shows ${s.yAxis}, so ${y} comes second: ${pt(x, y)}.`,
          'medium', ['coordinate-plane', 'real-world'], i
        ));
        i++;
      }
    }
  });
  const axisOptions = ['The x-axis', 'The y-axis', 'Neither axis', 'Both axes'];
  for (let k = 1; k <= 10; k++) {
    for (const onY of [true, false]) {
      const correct = onY ? 'The y-axis' : 'The x-axis';
      out.push(mcChoice(
        'math-5-coordinate-plane', 'math', '5',
        `On which axis does the point ${onY ? pt(0, k) : pt(k, 0)} lie?`,
        correct, axisOptions.filter((o) => o !== correct),
        onY
          ? `Its x-coordinate is 0, so the point never moves right from the origin. It sits ${units(k)} straight up, on the y-axis.`
          : `Its y-coordinate is 0, so the point never moves up from the origin. It sits ${units(k)} straight right, on the x-axis.`,
        'medium', ['coordinate-plane', 'axes'], i
      ));
      i++;
    }
  }
}

// math-5-patterns (5.OA.B.3) has runtime families for two patterns
// (apps/api/src/families/math-5-stored-skills.ts). Its old "next number"
// questions continued one pattern, which is grade 4 (4.OA.C.5).

// math-5-order-operations: PEMDAS with 2-3 operations
{
  let i = 0;
  for (let a = 1; a <= 15; a++) {
    for (let b = 1; b <= 10; b++) {
      for (let c = 1; c <= 10; c++) {
        if ((a + b + c) % 3 !== 0) continue;
        const variant = i % 4;
        if (variant === 0) {
          const result = a + b * c;
          out.push(mcNumeric('math-5-order-operations', 'math', '5', `${a} + ${b} × ${c} = ?`, result, `Multiply first: ${b} × ${c} = ${b * c}. Then add: ${a} + ${b * c} = ${result}.`, 'medium', ['order-of-operations'], i, 0));
        } else if (variant === 1) {
          const result = a * b - c;
          // A negative answer is grade 7; skipping it keeps every other question as it was.
          if (result >= 0) out.push(mcNumeric('math-5-order-operations', 'math', '5', `${a} × ${b} - ${c} = ?`, result, `Multiply first: ${a} × ${b} = ${a * b}. Then subtract: ${a * b} - ${c} = ${result}.`, 'medium', ['order-of-operations'], i, -50));
        } else if (variant === 2) {
          const result = (a + b) * c;
          out.push(mcNumeric('math-5-order-operations', 'math', '5', `(${a} + ${b}) × ${c} = ?`, result, `Parentheses first: ${a} + ${b} = ${a + b}. Then multiply: ${a + b} × ${c} = ${result}.`, 'medium', ['order-of-operations', 'parentheses'], i, 0));
        } else {
          const result = a * b + c * 2;
          out.push(mcNumeric('math-5-order-operations', 'math', '5', `${a} × ${b} + ${c} × 2 = ?`, result, `Multiply first: ${a} × ${b} = ${a * b} and ${c} × 2 = ${c * 2}. Then add: ${a * b} + ${c * 2} = ${result}.`, 'hard', ['order-of-operations'], i, 0));
        }
        i++;
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════
// GRADE 6
// ═══════════════════════════════════════════════════════════════════════

// math-6-absolute-value
{
  let i = 0;
  for (let n = -50; n <= 50; n++) {
    if (n === 0) continue;
    out.push(mcNumeric('math-6-absolute-value', 'math', '6', `|${n}| = ?`, Math.abs(n), `The absolute value of ${n} is its distance from 0 on the number line, which is ${Math.abs(n)}.`, Math.abs(n) <= 10 ? 'easy' : 'medium', ['absolute-value'], i, 0));
    i++;
  }
  i = 0;
  for (let a = -30; a <= 30; a++) {
    for (let b = -30; b <= 30; b += 7) {
      if (Math.abs(a) === Math.abs(b)) continue;
      const greater = Math.abs(a) > Math.abs(b) ? a : b;
      out.push(mcChoice('math-6-absolute-value', 'math', '6', `Which has the GREATER absolute value: ${a} or ${b}?`, String(greater), [String(a === greater ? b : a), 'They are equal', 'Cannot tell'], `|${a}| = ${Math.abs(a)} and |${b}| = ${Math.abs(b)}. ${greater} has the greater absolute value.`, 'medium', ['absolute-value', 'compare'], i));
      i++;
    }
  }
}

// math-6-area-polygons: triangles, parallelograms, trapezoids
{
  let i = 0;
  for (let base = 2; base <= 20; base++) {
    for (let height = 2; height <= 20; height++) {
      if ((base + height) % 3 !== 0) continue;
      const area = (base * height) / 2;
      out.push(mcNumeric('math-6-area-polygons', 'math', '6', `A triangle has a base of ${base} units and a height of ${height} units. What is its area?`, area, `Area of a triangle = (base × height) ÷ 2 = (${base} × ${height}) ÷ 2 = ${area} square units.`, area <= 50 ? 'easy' : 'medium', ['area', 'triangles'], i, 0));
      i++;
    }
  }
  i = 0;
  for (let base = 2; base <= 20; base++) {
    for (let height = 2; height <= 20; height++) {
      if ((base + height) % 4 !== 0) continue;
      const area = base * height;
      out.push(mcNumeric('math-6-area-polygons', 'math', '6', `A parallelogram has a base of ${base} units and a height of ${height} units. What is its area?`, area, `Area of a parallelogram = base × height = ${base} × ${height} = ${area} square units.`, area <= 100 ? 'easy' : 'medium', ['area', 'parallelograms'], i, 0));
      i++;
    }
  }
  i = 0;
  for (let b1 = 2; b1 <= 15; b1++) {
    for (let b2 = 2; b2 <= 15; b2++) {
      for (let h = 2; h <= 10; h++) {
        if ((b1 + b2 + h) % 5 !== 0) continue;
        if (((b1 + b2) * h) % 2 !== 0) continue; // only whole-number areas
        const area = ((b1 + b2) * h) / 2;
        out.push(mcNumeric('math-6-area-polygons', 'math', '6', `A trapezoid has parallel sides of ${b1} and ${b2} units, and a height of ${h} units. What is its area?`, area, `Area of a trapezoid = ((base1 + base2) × height) ÷ 2 = ((${b1} + ${b2}) × ${h}) ÷ 2 = ${area} square units.`, 'hard', ['area', 'trapezoids'], i, 0));
        i++;
      }
    }
  }
}

// math-6-divide-fractions
{
  let i = 0;
  const denoms = [2, 3, 4, 5, 6, 8, 9, 10, 12];
  for (const d1 of denoms) {
    for (let n1 = 1; n1 < d1; n1++) {
      for (const d2 of denoms) {
        for (let n2 = 1; n2 < d2; n2++) {
          if ((n1 + d1 + n2 + d2) % 6 !== 0) continue;
          const [simpNum, simpDen] = simplifyFraction(n1 * d2, d1 * n2);
          const correct = simpDen === 1 ? `${simpNum}` : `${simpNum}/${simpDen}`;
          out.push(mcChoice(
            'math-6-divide-fractions', 'math', '6',
            `${n1}/${d1} ÷ ${n2}/${d2} = ?`, correct,
            fractionDistractors(simpNum, simpDen, [[n1 * n2, d1 * d2], [n1 * d2 + 1, d1 * n2], [simpNum + 1, simpDen]]),
            `${n1}/${d1} ÷ ${n2}/${d2} = ${n1}/${d1} × ${d2}/${n2} = ${n1 * d2}/${d1 * n2}, which simplifies to ${correct}.`,
            'medium', ['fractions', 'divide'], i
          ));
          i++;
        }
      }
    }
  }
}

// math-6-exponents
{
  let i = 0;
  for (let base = 2; base <= 12; base++) {
    for (let exp = 2; exp <= 4; exp++) {
      const result = Math.pow(base, exp);
      out.push(mcNumeric('math-6-exponents', 'math', '6', `${base}^${exp} = ?`, result, `${base}^${exp} means ${Array(exp).fill(base).join(' × ')} = ${result}.`, result <= 100 ? 'easy' : 'medium', ['exponents'], i, 0));
      i++;
    }
  }
  for (let base = 2; base <= 10; base++) {
    out.push(mcChoice('math-6-exponents', 'math', '6', `What does ${base}^3 mean?`, `${base} × ${base} × ${base}`, [`${base} × 3`, `${base} + ${base} + ${base}`, `${base} + 3`], `${base}^3 means ${base} multiplied by itself 3 times: ${base} × ${base} × ${base}.`, 'medium', ['exponents', 'vocabulary'], i));
    i++;
  }
}

// math-6-negative-numbers (6.NS.C.5, 6.NS.C.6): what signed numbers mean and
// where they sit on the number line and coordinate plane. Adding and
// subtracting them is grade 7 (math-7-add-subtract-rational).
// Spec: content/specs/math/6/NS.md.
{
  const units = (n: number) => `${n} ${n === 1 ? 'unit' : 'units'}`;
  const pt = (x: number, y: number) => `(${x}, ${y})`;
  let i = 0;
  const situations: { setup: (neg: number, pos: number) => string; negAsk: string; posAsk: string; negWhy: (neg: number) => string; posWhy: (pos: number) => string; negs: number[]; poss: number[] }[] = [
    {
      setup: (neg, pos) => `A diver is ${neg} meters below the surface of a lake. A gull flies ${pos} meters above the surface.`,
      negAsk: "the diver's position", posAsk: "the gull's position",
      negWhy: (neg) => `The surface is 0, and below it is the negative direction, so ${neg} meters below is -${neg}.`,
      posWhy: (pos) => `The surface is 0, and above it is the positive direction, so ${pos} meters above is ${pos}.`,
      negs: [4, 6, 9, 12, 15, 18], poss: [3, 5, 8, 10, 14, 20],
    },
    {
      setup: (neg, pos) => `Overnight the temperature fell to ${neg} degrees below zero. By noon it was ${pos} degrees above zero.`,
      negAsk: 'the overnight temperature', posAsk: 'the temperature at noon',
      negWhy: (neg) => `Temperatures below zero are negative, so ${neg} degrees below zero is -${neg}.`,
      posWhy: (pos) => `Temperatures above zero are positive, so ${pos} degrees above zero is ${pos}.`,
      negs: [2, 5, 7, 11, 14, 19], poss: [3, 6, 12, 17, 21, 25],
    },
    {
      setup: (neg, pos) => `Jada deposited $${pos} into her bank account. The next week she withdrew $${neg}.`,
      negAsk: 'the change to her balance from the withdrawal', posAsk: 'the change to her balance from the deposit',
      negWhy: (neg) => `A withdrawal takes money out, so it lowers the balance by ${neg} dollars: -${neg}.`,
      posWhy: (pos) => `A deposit puts money in, so it raises the balance by ${pos} dollars: ${pos}.`,
      negs: [15, 20, 35, 40, 55, 65], poss: [25, 30, 45, 60, 80, 90],
    },
    {
      setup: (neg, pos) => `A football team lost ${neg} yards on one play and gained ${pos} yards on the next play.`,
      negAsk: 'the change in position on the first play', posAsk: 'the change in position on the second play',
      negWhy: (neg) => `Losing yards moves the team backward, the negative direction, so the first play is -${neg}.`,
      posWhy: (pos) => `Gaining yards moves the team forward, the positive direction, so the second play is ${pos}.`,
      negs: [2, 3, 5, 8, 11, 13], poss: [4, 6, 7, 9, 12, 15],
    },
    {
      setup: (neg, pos) => `A hilltop is ${pos} feet above sea level. The floor of a nearby cave is ${neg} feet below sea level.`,
      negAsk: 'the elevation of the cave floor', posAsk: 'the elevation of the hilltop',
      negWhy: (neg) => `Sea level is 0, and below it is negative, so ${neg} feet below sea level is -${neg}.`,
      posWhy: (pos) => `Sea level is 0, and above it is positive, so ${pos} feet above sea level is ${pos}.`,
      negs: [10, 30, 45, 70, 85, 95], poss: [120, 250, 400, 650, 800, 1200],
    },
  ];
  for (const s of situations) {
    s.negs.forEach((neg, ni) => {
      s.poss.forEach((pos, pi) => {
        if (neg === pos || (ni + pi) % 2 !== 0) return;
        const askNeg = ni % 2 === 0;
        out.push(mcChoice(
          'math-6-negative-numbers', 'math', '6',
          `${s.setup(neg, pos)} Which integer represents ${askNeg ? s.negAsk : s.posAsk}?`,
          String(askNeg ? -neg : pos), [String(askNeg ? neg : -pos), String(askNeg ? pos : neg), String(askNeg ? -pos : -neg)],
          askNeg ? s.negWhy(neg) : s.posWhy(pos),
          'easy', ['integers', 'opposite-directions'], i
        ));
        i++;
      });
    });
  }
  for (const n of [-30, -24, -17, -12, -9, -8, -5, -3, -2, 2, 3, 4, 6, 7, 11, 13, 16, 20, 25, 28]) {
    const recip = `1/${Math.abs(n)}`;
    out.push(mcChoice(
      'math-6-negative-numbers', 'math', '6',
      `What is the opposite of ${n}?`,
      String(-n), [String(n), recip, `-${recip}`],
      `The opposite of ${n} is the number the same distance from 0 on the other side of 0, which is ${-n}. A fraction like ${recip} is a reciprocal, not an opposite.`,
      'easy', ['integers', 'opposites'], i
    ));
    i++;
  }
  for (const n of [2, 3, 4, 6, 7, 9, 10, 12, 15, 18, 21, 26]) {
    out.push(mcChoice(
      'math-6-negative-numbers', 'math', '6',
      `What is -(-${n})?`,
      String(n), [String(-n), '0', String(-2 * n)],
      `-(-${n}) means the opposite of -${n}. The opposite of -${n} is ${n}, because the opposite of an opposite is the number you started with.`,
      'medium', ['integers', 'opposites'], i
    ));
    i++;
  }
  // 6.NS.C.6b: the signs of a pair name its quadrant.
  for (let x = -10; x <= 10; x++) {
    for (let y = -10; y <= 10; y++) {
      if (x === 0 || y === 0 || (Math.abs(x) + Math.abs(y)) % 6 !== 0) continue;
      const quadrant = x > 0 && y > 0 ? 'I' : x < 0 && y > 0 ? 'II' : x < 0 && y < 0 ? 'III' : 'IV';
      out.push(mcChoice(
        'math-6-negative-numbers', 'math', '6',
        `Which quadrant is the point ${pt(x, y)} located in?`,
        `Quadrant ${quadrant}`, ['I', 'II', 'III', 'IV'].filter((q) => q !== quadrant).map((q) => `Quadrant ${q}`),
        `${pt(x, y)} has ${x > 0 ? 'a positive x' : 'a negative x'} and ${y > 0 ? 'a positive y' : 'a negative y'}, placing it in Quadrant ${quadrant}.`,
        'medium', ['coordinate-plane', 'quadrants'], i
      ));
      i++;
    }
  }
  const axisOptions = ['The x-axis', 'The y-axis', 'Neither axis', 'Both axes'];
  for (const k of [-2, -4, -5, -7, -9]) {
    for (const onY of [true, false]) {
      const correct = onY ? 'The y-axis' : 'The x-axis';
      out.push(mcChoice(
        'math-6-negative-numbers', 'math', '6',
        `On which axis does the point ${onY ? pt(0, k) : pt(k, 0)} lie?`,
        correct, axisOptions.filter((o) => o !== correct),
        onY
          ? `Its x-coordinate is 0, so the point is neither left nor right of the origin. It sits ${units(-k)} straight down, on the y-axis.`
          : `Its y-coordinate is 0, so the point is neither above nor below the origin. It sits ${units(-k)} straight left, on the x-axis.`,
        'medium', ['coordinate-plane', 'axes'], i
      ));
      i++;
    }
  }
  // 6.NS.C.6b: pairs that differ only in sign are reflections.
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 9; b++) {
      // |x| = |y| would make the swapped option equal another option.
      if (a === b || (5 * a + b) % 7 !== 0) continue;
      [[a, b], [-a, b], [-a, -b], [a, -b]].forEach(([x, y], si) => {
        const acrossX = (a + b + si) % 2 === 0;
        const image = acrossX ? pt(x!, -y!) : pt(-x!, y!);
        out.push(mcChoice(
          'math-6-negative-numbers', 'math', '6',
          `The point ${pt(x!, y!)} is reflected across the ${acrossX ? 'x' : 'y'}-axis. What are the coordinates of its reflection?`,
          image, [acrossX ? pt(-x!, y!) : pt(x!, -y!), pt(-x!, -y!), pt(y!, x!)],
          acrossX
            ? `Reflecting across the x-axis keeps the x-coordinate and changes the sign of the y-coordinate, so ${pt(x!, y!)} becomes ${image}.`
            : `Reflecting across the y-axis changes the sign of the x-coordinate and keeps the y-coordinate, so ${pt(x!, y!)} becomes ${image}.`,
          'hard', ['coordinate-plane', 'reflections'], i
        ));
        i++;
      });
    }
  }
  // 6.NS.C.6c: place a pair with negative coordinates.
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      if ((3 * a + b) % 7 !== 0) continue;
      [[a, b], [-a, b], [-a, -b], [a, -b]].forEach(([x, y]) => {
        if (x === y) return;
        const where = `${units(a)} ${x! > 0 ? 'right' : 'left'} of the origin and ${units(b)} ${y! > 0 ? 'above' : 'below'} it`;
        out.push(mcChoice(
          'math-6-negative-numbers', 'math', '6',
          `A point is ${where}. What are its coordinates?`,
          pt(x!, y!), [pt(y!, x!), pt(-x!, y!), pt(x!, -y!)],
          `${x! > 0 ? 'Right' : 'Left'} of the origin makes the x-coordinate ${x! > 0 ? 'positive' : 'negative'}, and ${y! > 0 ? 'above' : 'below'} it makes the y-coordinate ${y! > 0 ? 'positive' : 'negative'}, so the point is ${pt(x!, y!)}.`,
          'medium', ['coordinate-plane', 'ordered-pairs'], i
        ));
        i++;
      });
    }
  }
}

// math-6-one-step-equations
{
  let i = 0;
  for (let x = -20; x <= 20; x++) {
    for (let a = 1; a <= 20; a++) {
      if ((x + a * 3) % 7 !== 0) continue;
      const b = x + a;
      out.push(mcNumeric('math-6-one-step-equations', 'math', '6', `Solve for x: x + ${a} = ${b}`, x, `x + ${a} = ${b}. Subtract ${a} from both sides: x = ${b} - ${a} = ${x}.`, 'medium', ['equations', 'addition'], i, -50));
      i++;
    }
  }
  i = 0;
  for (let x = -20; x <= 20; x++) {
    for (let a = 1; a <= 20; a++) {
      if ((x + a * 5) % 6 !== 0) continue;
      const b = x - a;
      out.push(mcNumeric('math-6-one-step-equations', 'math', '6', `Solve for x: x - ${a} = ${b}`, x, `x - ${a} = ${b}. Add ${a} to both sides: x = ${b} + ${a} = ${x}.`, 'medium', ['equations', 'subtraction'], i, -50));
      i++;
    }
  }
  i = 0;
  for (let x = -12; x <= 12; x++) {
    if (x === 0) continue;
    for (let a = 2; a <= 12; a++) {
      if ((x + a) % 3 !== 0) continue;
      const b = x * a;
      out.push(mcNumeric('math-6-one-step-equations', 'math', '6', `Solve for x: ${a}x = ${b}`, x, `${a}x = ${b}. Divide both sides by ${a}: x = ${b} ÷ ${a} = ${x}.`, 'medium', ['equations', 'multiplication'], i, -150));
      i++;
    }
  }
}

// math-6-percent-problems
{
  let i = 0;
  const percents = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 90];
  for (const p of percents) {
    for (let n = 10; n <= 400; n += 5) {
      if (((p * n) / 100) % 1 !== 0) continue; // whole-number results only
      if ((n + p) % 11 !== 0) continue;
      const result = (p * n) / 100;
      out.push(mcNumeric('math-6-percent-problems', 'math', '6', `What is ${p}% of ${n}?`, result, `${p}% of ${n} = (${p} ÷ 100) × ${n} = ${result}.`, result <= 50 ? 'easy' : 'medium', ['percent'], i, 0));
      i++;
    }
  }
  i = 0;
  for (const p of percents) {
    for (let n = 10; n <= 200; n += 5) {
      if (((p * n) / 100) % 1 !== 0) continue;
      if ((n + p) % 13 !== 0) continue;
      const increase = n + (p * n) / 100;
      out.push(mcNumeric('math-6-percent-problems', 'math', '6', `A $${n} item increases in price by ${p}%. What is the new price?`, increase, `${p}% of $${n} = $${(p * n) / 100}. New price = $${n} + $${(p * n) / 100} = $${increase}.`, 'hard', ['percent', 'word-problem'], i, 0));
      i++;
    }
  }
}

// math-6-ratios-unit-rates
{
  let i = 0;
  for (let a = 2; a <= 30; a++) {
    for (let b = 2; b <= 30; b++) {
      if ((a + b) % 7 !== 0) continue;
      const [simpA, simpB] = simplifyFraction(a, b);
      if (simpA === a && simpB === b) continue; // skip already-simplified ratios, not interesting to ask
      out.push(mcChoice('math-6-ratios-unit-rates', 'math', '6', `Simplify the ratio ${a}:${b} to its simplest form.`, `${simpA}:${simpB}`, [`${a}:${b}`, `${simpA + 1}:${simpB}`, `${simpA}:${simpB + 1}`], `${a}:${b} simplifies to ${simpA}:${simpB} by dividing both numbers by their greatest common factor.`, 'medium', ['ratios', 'simplify'], i));
      i++;
    }
  }
  i = 0;
  const items = ['apples', 'miles', 'dollars', 'pages', 'cups of flour', 'laps'];
  for (const item of items) {
    for (let total = 10; total <= 200; total += 3) {
      for (let units = 2; units <= 20; units++) {
        if (total % units !== 0) continue;
        if ((total + units) % 9 !== 0) continue;
        const rate = total / units;
        out.push(mcNumeric('math-6-ratios-unit-rates', 'math', '6', `If ${total} ${item} cost the same as ${units} units, what is the unit rate (${item} per unit)?`, rate, `${total} ÷ ${units} = ${rate} ${item} per unit.`, 'medium', ['unit-rate', 'word-problem'], i, 0));
        i++;
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════
// GRADE 7
// ═══════════════════════════════════════════════════════════════════════

// math-7-add-subtract-rational: integer addition/subtraction with negatives.
{
  let i = 0;
  // Step 3 covers both signs of a (never 0) in 336 items.
  for (let a = -20; a <= 20; a += 3) {
    for (const b of [-15, -10, -7, -5, -3, -1, 1, 3, 5, 7, 10, 15]) {
      const sum = a + b;
      // The rule each explanation states must match the sign of b
      // (verify-content.ts checks this).
      out.push(mcNumeric(
        'math-7-add-subtract-rational', 'math', '7',
        `${a} + (${b}) = ?`, sum,
        b < 0
          ? `${a} + (${b}) = ${a} − ${-b} = ${sum}. Adding a negative is the same as subtracting its positive value.`
          : `${a} + ${b} = ${sum}. Adding a positive number moves right on the number line, by ${b}.`,
        'medium', ['rational-numbers', 'addition'], i, -1000
      ));
      i++;
      const diff = a - b;
      out.push(mcNumeric(
        'math-7-add-subtract-rational', 'math', '7',
        `${a} − (${b}) = ?`, diff,
        b < 0
          ? `${a} − (${b}) = ${a} + ${-b} = ${diff}. Subtracting a negative is the same as adding its positive value.`
          : `${a} − ${b} = ${diff}. Subtracting a positive number moves left on the number line, by ${b}.`,
        'medium', ['rational-numbers', 'subtraction'], i, -1000
      ));
      i++;
    }
  }
}

// math-7-multiply-divide-rational: integer multiplication/division with negatives.
{
  let i = 0;
  for (let a = -12; a <= 12; a++) {
    if (a === 0) continue;
    for (const b of [-9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const product = a * b;
      out.push(mcNumeric(
        'math-7-multiply-divide-rational', 'math', '7',
        `${a} × (${b}) = ?`, product,
        `${a} × (${b}) = ${product}. ${(a < 0) !== (b < 0) ? 'A negative times a positive (or vice versa) gives a negative result.' : 'Two negatives (or two positives) multiplied together give a positive result.'}`,
        'medium', ['rational-numbers', 'multiplication'], i, -1000
      ));
      i++;
      if (i > 280) break;
    }
    if (i > 280) break;
  }
  i = 0;
  for (let q = -15; q <= 15; q++) {
    if (q === 0) continue;
    for (const b of [-9, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 9]) {
      const a = q * b; // ensures exact division
      out.push(mcNumeric(
        'math-7-multiply-divide-rational', 'math', '7',
        `${a} ÷ (${b}) = ?`, q,
        `${a} ÷ (${b}) = ${q}. ${(a < 0) !== (b < 0) ? 'A negative divided by a positive (or vice versa) gives a negative result.' : 'Two negatives (or two positives) divided give a positive result.'}`,
        'medium', ['rational-numbers', 'division'], i, -1000
      ));
      i++;
      if (i > 200) break;
    }
    if (i > 200) break;
  }
}

// math-7-two-step-equations: solve ax + b = c for x.
{
  let i = 0;
  for (let a = 2; a <= 12; a++) {
    for (let x = -10; x <= 10; x++) {
      if (x === 0) continue;
      for (const b of [-7, -4, -2, 1, 3, 6, 9]) {
        const c = a * x + b;
        out.push(mcNumeric(
          'math-7-two-step-equations', 'math', '7',
          `Solve for x: ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} = ${c}`, x,
          `${a}x = ${c} ${b >= 0 ? '− ' + b : '+ ' + Math.abs(b)} = ${c - b}, so x = ${c - b} ÷ ${a} = ${x}.`,
          'medium', ['equations', 'two-step'], i, -1000
        ));
        i++;
        if (i > 450) break;
      }
      if (i > 450) break;
    }
    if (i > 450) break;
  }
}

// math-7-linear-expressions: combine like terms, evaluate at a given value.
{
  let i = 0;
  for (let a = 1; a <= 12; a++) {
    for (let b = 1; b <= 12; b++) {
      for (const op of ['+', '−'] as const) {
        const combined = op === '+' ? a + b : a - b;
        out.push(mcChoice(
          'math-7-linear-expressions', 'math', '7',
          `Combine like terms: ${a}x ${op} ${b}x`,
          `${combined}x`,
          [`${combined + 1}x`, `${a}x${op}${b}`, `${Math.abs(combined) + 2}x`],
          `${a}x ${op} ${b}x = ${combined}x, since both terms have the variable x and you just ${op === '+' ? 'add' : 'subtract'} the coefficients.`,
          'medium', ['linear-expressions', 'like-terms'], i
        ));
        i++;
        if (i > 280) break;
      }
      if (i > 280) break;
    }
    if (i > 280) break;
  }
  i = 0;
  for (let a = 1; a <= 10; a++) {
    for (let b = -8; b <= 8; b++) {
      if (b === 0) continue;
      for (let x = -6; x <= 6; x++) {
        if (x === 0) continue;
        const value = a * x + b;
        out.push(mcNumeric(
          'math-7-linear-expressions', 'math', '7',
          `Evaluate ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} when x = ${x}.`, value,
          `${a}(${x}) ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} = ${a * x} ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} = ${value}.`,
          'medium', ['linear-expressions', 'evaluating'], i, -1000
        ));
        i++;
        if (i > 220) break;
      }
      if (i > 220) break;
    }
    if (i > 220) break;
  }
}

// math-7-proportional-relationships: unit rates and scaling proportions.
{
  const contexts: Array<[string, string, string]> = [
    ['recipe', 'cups of flour', 'servings'], ['car trip', 'miles', 'hours'], ['factory', 'toys', 'hours'],
    ['store', 'dollars', 'items'], ['runner', 'miles', 'minutes'], ['painter', 'gallons of paint', 'rooms'],
    ['typist', 'words', 'minutes'], ['farm', 'eggs', 'chickens'],
  ];
  let i = 0;
  for (const [context, unitA, unitB] of contexts) {
    for (let rate = 2; rate <= 12; rate++) {
      for (let base = 1; base <= 10; base++) {
        const totalA = rate * base;
        for (const scale of [2, 3, 4, 5]) {
          const newB = base * scale;
          const newA = rate * newB;
          out.push(mcNumeric(
            'math-7-proportional-relationships', 'math', '7',
            `At a ${context}, ${totalA} ${unitA} are used for every ${base} ${unitB}. At this same rate, how many ${unitA} are needed for ${newB} ${unitB}?`,
            newA,
            `The rate is ${totalA} ÷ ${base} = ${rate} ${unitA} per ${unitB}. For ${newB} ${unitB}: ${rate} × ${newB} = ${newA}.`,
            'medium', ['proportional-relationships', 'unit-rate'], i, 0
          ));
          i++;
          if (i > 320) break;
        }
        if (i > 320) break;
      }
      if (i > 320) break;
    }
    if (i > 320) break;
  }
}

// math-7-percent-applications: percent of a number, discounts, tax.
{
  let i = 0;
  for (const percent of [5, 10, 15, 20, 25, 30, 40, 50, 60, 75]) {
    for (let base = 20; base <= 300; base += 4) {
      const amount = Math.round((percent / 100) * base);
      out.push(mcNumeric(
        'math-7-percent-applications', 'math', '7',
        `What is ${percent}% of ${base}?`, amount,
        `${percent}% of ${base} = (${percent}/100) × ${base} = ${amount}.`,
        'medium', ['percent', 'percent-of-number'], i, 0
      ));
      i++;
      if (i > 280) break;
    }
    if (i > 280) break;
  }
  i = 0;
  for (const discountPct of [10, 15, 20, 25, 30, 40, 50]) {
    for (let price = 20; price <= 200; price += 5) {
      const discount = Math.round((discountPct / 100) * price);
      const finalPrice = price - discount;
      out.push(mcNumeric(
        'math-7-percent-applications', 'math', '7',
        `A $${price} item is on sale for ${discountPct}% off. What is the final price?`, finalPrice,
        `${discountPct}% of $${price} = $${discount} off. $${price} − $${discount} = $${finalPrice}.`,
        'medium', ['percent', 'discount'], i, 0
      ));
      i++;
      if (i > 180) break;
    }
    if (i > 180) break;
  }
}

// math-7-probability: simple probability as a fraction of favorable/total outcomes.
{
  const scenarios: Array<[string, number]> = [
    ['rolling a standard 6-sided die', 6], ['picking a card from a standard 52-card deck', 52],
    ['spinning a spinner with 8 equal sections', 8], ['picking a marble from a bag of 20 marbles', 20],
    ['picking a ball from a bin of 10 balls', 10], ['drawing a tile from a bag of 15 letter tiles', 15],
  ];
  let i = 0;
  for (const [scenario, total] of scenarios) {
    for (let favorable = 1; favorable < total; favorable++) {
      // Only keep fractions that simplify cleanly for a clear answer.
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      const g = gcd(favorable, total);
      const simpN = favorable / g;
      const simpD = total / g;
      out.push(mcChoice(
        'math-7-probability', 'math', '7',
        `When ${scenario}, what is the probability of a specific outcome that matches ${favorable} out of the ${total} equally likely results? Give your answer as a simplified fraction.`,
        `${simpN}/${simpD}`,
        fractionDistractors(simpN, simpD, [[favorable, total], [simpN + 1, simpD], [simpN, simpD + 1]]),
        `Probability = favorable outcomes ÷ total outcomes = ${favorable}/${total}, which simplifies to ${simpN}/${simpD}.`,
        'medium', ['probability', 'simple-probability'], i
      ));
      i++;
      if (i > 320) break;
    }
    if (i > 320) break;
  }
}

// math-7-circles: circumference and area using π ≈ 3.14.
{
  let i = 0;
  for (let r = 1; r <= 50; r++) {
    const circumference = Math.round(2 * 3.14 * r * 100) / 100;
    out.push(mcChoice(
      'math-7-circles', 'math', '7',
      `A circle has a radius of ${r} ${r === 1 ? 'unit' : 'units'}. What is its circumference? (Use π ≈ 3.14)`,
      `${circumference} units`,
      [`${Math.round((circumference + r) * 100) / 100} units`, `${Math.round((3.14 * r) * 100) / 100} units`, `${Math.round((2 * r) * 100) / 100} units`],
      `Circumference = 2πr = 2 × 3.14 × ${r} = ${circumference} units.`,
      'medium', ['circles', 'circumference'], i
    ));
    i++;
  }
  i = 0;
  for (let r = 1; r <= 50; r++) {
    const area = Math.round(3.14 * r * r * 100) / 100;
    // Delta-based distractors (not alternate-formula values), so they can't
    // coincidentally collide with the correct answer for small r the way
    // "2πr" or "πr" sometimes numerically equal "πr²" when r is 1 or 2.
    const distractors = [
      Math.round((area + Math.max(1, r)) * 100) / 100,
      Math.round((area * 2) * 100) / 100,
      Math.round((area - Math.max(1, Math.floor(r / 2))) * 100) / 100,
    ];
    out.push(mcChoice(
      'math-7-circles', 'math', '7',
      `A circle has a radius of ${r} ${r === 1 ? 'unit' : 'units'}. What is its area? (Use π ≈ 3.14)`,
      `${area} square units`,
      distractors.map((d) => `${d} square units`),
      `Area = πr² = 3.14 × ${r}² = 3.14 × ${r * r} = ${area} square units.`,
      'medium', ['circles', 'area'], i
    ));
    i++;
  }
}

// ═══════════════════════════════════════════════════════════════════════
// GRADE 8
// ═══════════════════════════════════════════════════════════════════════

// math-8-exponent-rules
{
  let i = 0;
  // Product rule: a^m * a^n = a^(m+n)
  for (let base = 2; base <= 10; base++) {
    for (let m = 1; m <= 5; m++) {
      for (let n = 1; n <= 5; n++) {
        if (m + n > 8) continue; // keep results reasonable in size
        out.push(mcChoice('math-8-exponent-rules', 'math', '8', `${base}^${m} × ${base}^${n} = ?`, `${base}^${m + n}`, [`${base}^${m + n + 1}`, `${base * 2}^${m + n}`, `${base}^${Math.abs(m - n)}`], `When multiplying powers with the same base, add the exponents: ${base}^${m} × ${base}^${n} = ${base}^${m + n}.`, 'medium', ['exponent-rules', 'product-rule'], i));
        i++;
      }
    }
  }
  // Quotient rule: a^m / a^n = a^(m-n), m > n
  i = 0;
  for (let base = 2; base <= 10; base++) {
    for (let m = 2; m <= 8; m++) {
      for (let n = 1; n < m; n++) {
        out.push(mcChoice('math-8-exponent-rules', 'math', '8', `${base}^${m} ÷ ${base}^${n} = ?`, `${base}^${m - n}`, [`${base}^${m + n}`, `${base}^${m * n}`, `1^${m - n}`], `When dividing powers with the same base, subtract the exponents: ${base}^${m} ÷ ${base}^${n} = ${base}^${m - n}.`, 'medium', ['exponent-rules', 'quotient-rule'], i));
        i++;
      }
    }
  }
  // Power rule: (a^m)^n = a^(m*n)
  i = 0;
  for (let base = 2; base <= 10; base++) {
    for (let m = 1; m <= 4; m++) {
      for (let n = 2; n <= 4; n++) {
        if (m * n > 10) continue;
        out.push(mcChoice('math-8-exponent-rules', 'math', '8', `(${base}^${m})^${n} = ?`, `${base}^${m * n}`, [`${base}^${m * n + 1}`, `${base}^${m}`, `${base * n}^${m}`], `When raising a power to a power, multiply the exponents: (${base}^${m})^${n} = ${base}^${m * n}.`, 'medium', ['exponent-rules', 'power-rule'], i));
        i++;
      }
    }
  }
  // Zero and negative exponents
  for (let base = 2; base <= 12; base++) {
    out.push(mcNumeric('math-8-exponent-rules', 'math', '8', `${base}^0 = ?`, 1, `Any nonzero number raised to the power of 0 equals 1. ${base}^0 = 1.`, 'medium', ['exponent-rules', 'zero-exponent'], base, 0));
  }
  for (let base = 2; base <= 10; base++) {
    out.push(mcChoice('math-8-exponent-rules', 'math', '8', `${base}^-1 = ?`, `1/${base}`, [`-${base}`, `${base}`, `-1/${base}`], `A negative exponent means the reciprocal: ${base}^-1 = 1/${base}.`, 'hard', ['exponent-rules', 'negative-exponent'], base));
  }
}

// math-8-functions
{
  let i = 0;
  for (let m = 1; m <= 10; m++) {
    for (let b = -10; b <= 10; b++) {
      for (let x = -5; x <= 5; x++) {
        if ((m + b + x) % 9 !== 0) continue;
        const result = m * x + b;
        out.push(mcNumeric('math-8-functions', 'math', '8', `If f(x) = ${m}x ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)}, what is f(${x})?`, result, `f(${x}) = ${m}(${x}) ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${m * x} ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${result}.`, 'medium', ['functions', 'evaluate'], i, -200));
        i++;
      }
    }
  }
  const relationSets: Array<{ pairs: string; isFunction: boolean }> = [
    { pairs: '(1,2), (2,4), (3,6), (4,8)', isFunction: true },
    { pairs: '(1,2), (1,5), (2,4), (3,6)', isFunction: false },
    { pairs: '(0,0), (1,1), (2,4), (3,9)', isFunction: true },
    { pairs: '(2,3), (2,5), (4,7), (5,9)', isFunction: false },
    { pairs: '(5,1), (6,2), (7,3), (8,4)', isFunction: true },
    { pairs: '(3,1), (3,2), (3,3), (3,4)', isFunction: false },
  ];
  for (const r of relationSets) {
    out.push(tf('math-8-functions', 'math', '8', `The relation ${r.pairs} represents a function (every input has exactly one output).`, r.isFunction, r.isFunction ? `Yes — every x-value (input) appears only once, so each input has exactly one output.` : `No — at least one x-value (input) appears more than once with different outputs, so this is not a function.`, 'hard', ['functions', 'definition']));
  }
  out.push(mc('math-8-functions', 'math', '8', 'A function is a relation where:', ['Every output has exactly one input', 'Each input equals its output', 'Every input has exactly one output', 'It has no inputs or outputs'], 2, 'A function assigns each input (x-value) to exactly one output (y-value) — inputs cannot repeat with different outputs.', 'medium', ['functions', 'vocabulary']));
}

// math-8-irrational-numbers
{
  let i = 0;
  const perfectSquares = new Set([1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144]);
  for (let n = 1; n <= 150; n++) {
    const isPerfectSquare = perfectSquares.has(n);
    const isRational = isPerfectSquare;
    out.push(tf('math-8-irrational-numbers', 'math', '8', `√${n} is a rational number.`, isRational, isRational ? `Yes — ${n} is a perfect square (√${n} = ${Math.sqrt(n)}), so its square root is a whole number, which is rational.` : `No — ${n} is not a perfect square, so √${n} is an irrational number (a non-repeating, non-terminating decimal).`, isPerfectSquare ? 'easy' : 'medium', ['irrational-numbers', 'square-roots']));
    i++;
  }
  i = 0;
  for (const n of [...perfectSquares]) {
    out.push(mcNumeric('math-8-irrational-numbers', 'math', '8', `√${n} = ?`, Math.sqrt(n), `${n} is a perfect square: ${Math.sqrt(n)} × ${Math.sqrt(n)} = ${n}, so √${n} = ${Math.sqrt(n)}.`, 'easy', ['irrational-numbers', 'perfect-squares'], i, 0));
    i++;
  }
  const classify: Array<{ num: string; isRational: boolean; why: string }> = [
    { num: '0.5', isRational: true, why: 'it can be written as a fraction, 1/2' },
    { num: '0.333... (repeating)', isRational: true, why: 'repeating decimals can always be written as a fraction (1/3)' },
    { num: 'π (pi)', isRational: false, why: 'it is a non-repeating, non-terminating decimal that cannot be written as a simple fraction' },
    { num: '7', isRational: true, why: 'whole numbers can always be written as a fraction, like 7/1' },
    { num: '-3/4', isRational: true, why: 'it is already written as a fraction of two integers' },
  ];
  for (const c of classify) {
    out.push(tf('math-8-irrational-numbers', 'math', '8', `${c.num} is a rational number.`, c.isRational, `${c.isRational ? 'Yes' : 'No'} — ${c.why}.`, 'medium', ['irrational-numbers', 'classify']));
  }
  out.push(mc('math-8-irrational-numbers', 'math', '8', 'An irrational number is one that:', ['Is a negative number', 'Can be written as a fraction of integers', 'Is a whole number with no decimal', 'Cannot be written as a fraction of integers'], 3, 'Irrational numbers (like π and √2) cannot be expressed as a ratio of two integers.', 'medium', ['irrational-numbers', 'vocabulary']));
}

// math-8-linear-equations: multi-step, variables on both sides
{
  let i = 0;
  for (let x = -20; x <= 20; x++) {
    for (let a = 1; a <= 10; a++) {
      for (let c = 1; c <= 10; c++) {
        if ((x + a + c) % 11 !== 0) continue;
        // a*x + c = b  -->  solve for x
        const b = a * x + c;
        out.push(mcNumeric('math-8-linear-equations', 'math', '8', `Solve for x: ${a}x + ${c} = ${b}`, x, `${a}x + ${c} = ${b}. Subtract ${c}: ${a}x = ${b - c}. Divide by ${a}: x = ${x}.`, 'medium', ['linear-equations', 'two-step'], i, -300));
        i++;
      }
    }
  }
  i = 0;
  for (let x = -15; x <= 15; x++) {
    for (let a = 2; a <= 8; a++) {
      for (let b = 1; b <= 8; b++) {
        if (a === b) continue;
        if ((x + a + b) % 9 !== 0) continue;
        // a*x + c1 = b*x + c2  -->  (a-b)x = c2 - c1
        const c1 = 3;
        const c2Needed = (a - b) * x + c1;
        out.push(mcNumeric('math-8-linear-equations', 'math', '8', `Solve for x: ${a}x + ${c1} = ${b}x + ${c2Needed}`, x, `Subtract ${b}x from both sides: ${a - b}x + ${c1} = ${c2Needed}. Subtract ${c1}: ${a - b}x = ${c2Needed - c1}. Divide by ${a - b}: x = ${x}.`, 'hard', ['linear-equations', 'variables-both-sides'], i, -300));
        i++;
      }
    }
  }
}

// math-8-pythagorean-theorem
{
  let i = 0;
  const triples: [number, number, number][] = [
    [3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [7, 24, 25],
    [20, 21, 29], [12, 16, 20], [15, 20, 25], [9, 40, 41], [10, 24, 26], [18, 24, 30],
  ];
  for (const [a, b, c] of triples) {
    out.push(mcNumeric('math-8-pythagorean-theorem', 'math', '8', `A right triangle has legs of length ${a} and ${b}. What is the length of the hypotenuse?`, c, `By the Pythagorean theorem: a² + b² = c². ${a}² + ${b}² = ${a * a} + ${b * b} = ${a * a + b * b} = ${c}².  So c = ${c}.`, 'medium', ['pythagorean-theorem', 'find-hypotenuse'], i, 0));
    i++;
    out.push(mcNumeric('math-8-pythagorean-theorem', 'math', '8', `A right triangle has a hypotenuse of length ${c} and one leg of length ${a}. What is the length of the other leg?`, b, `By the Pythagorean theorem: a² + b² = c². ${c}² - ${a}² = ${c * c} - ${a * a} = ${b * b}.  So the missing leg = ${b}.`, 'hard', ['pythagorean-theorem', 'find-leg'], i, 0));
    i++;
  }
  out.push(mc('math-8-pythagorean-theorem', 'math', '8', 'The Pythagorean theorem (a² + b² = c²) applies to:', ['Right triangles only, where c is the hypotenuse', 'All triangles, regardless of their angles', 'Only equilateral triangles', 'Only circles'], 0, 'The Pythagorean theorem specifically relates the two legs and hypotenuse of a RIGHT triangle.', 'medium', ['pythagorean-theorem', 'vocabulary']));
  out.push(mc('math-8-pythagorean-theorem', 'math', '8', 'In the Pythagorean theorem, the hypotenuse is:', ['The shortest side of the triangle', 'Either of the two legs', 'The longest side, opposite the right angle', 'A side in a triangle with no right angle'], 2, 'The hypotenuse is always the longest side of a right triangle, located opposite the 90° angle.', 'easy', ['pythagorean-theorem', 'vocabulary']));
}

// math-8-scatter-plots
{
  const datasets: Array<{ context: string; trend: 'Positive' | 'Negative' | 'No'; desc: string }> = [
    { context: 'hours studied vs. test score', trend: 'Positive', desc: 'as hours studied increases, test scores tend to increase too' },
    { context: 'hours of TV watched vs. test score', trend: 'Negative', desc: 'as TV-watching hours increase, test scores tend to decrease' },
    { context: 'shoe size vs. favorite color', trend: 'No', desc: 'shoe size has no relationship to favorite color' },
    { context: 'age of a car vs. its resale value', trend: 'Negative', desc: 'as a car gets older, its resale value tends to decrease' },
    { context: 'temperature vs. ice cream sales', trend: 'Positive', desc: 'as temperature increases, ice cream sales tend to increase' },
    { context: 'a person’s height vs. their favorite number', trend: 'No', desc: 'height has no relationship to a favorite number' },
    { context: 'hours of exercise vs. resting heart rate', trend: 'Negative', desc: 'as weekly exercise increases, resting heart rate tends to decrease' },
    { context: 'number of employees vs. company revenue (in similar companies)', trend: 'Positive', desc: 'as the number of employees increases, revenue tends to increase' },
  ];
  let idx = 0;
  for (const d of datasets) {
    const otherTrends = [...['Positive', 'Negative', 'No'].filter((t) => t !== d.trend).map((t) => `${t} correlation`), 'A perfect circular pattern'];
    out.push(mc('math-8-scatter-plots', 'math', '8', `A scatter plot compares ${d.context}. Based on real-world expectations, what kind of correlation would you expect?`, [`${d.trend} correlation`, ...otherTrends] as [string, string, string, string], 0, `${d.trend} correlation is expected: ${d.desc}.`, 'medium', ['scatter-plots', 'correlation'], idx));
    idx++;
  }
  out.push(mc('math-8-scatter-plots', 'math', '8', 'A POSITIVE correlation in a scatter plot means:', ['The data points form a circle', 'As one variable increases, the other tends to decrease', 'As one variable increases, the other tends to increase', 'The two variables have no relationship'], 2, 'A positive correlation shows a general upward trend — both variables increase together.', 'medium', ['scatter-plots', 'vocabulary']));
  out.push(mc('math-8-scatter-plots', 'math', '8', 'A NEGATIVE correlation in a scatter plot means:', ['As one variable increases, the other tends to increase', 'The two variables have no relationship', 'The data points form a straight line', 'As one variable increases, the other tends to decrease'], 3, 'A negative correlation shows a general downward trend — as one variable increases, the other decreases.', 'medium', ['scatter-plots', 'vocabulary']));
  out.push(mc('math-8-scatter-plots', 'math', '8', 'A line of best fit on a scatter plot is used to:', ['Connect every single data point exactly', 'Show the trend and help make predictions', 'Prove the data has no pattern', 'Replace the need to collect data'], 1, 'A line of best fit approximates the overall trend, even though it may not pass through every point exactly.', 'hard', ['scatter-plots', 'line-of-best-fit']));
}

// math-8-slope
{
  function formatSlope(rise: number, run: number): string {
    if (run === 1) return `${rise}`;
    if (run === -1) return `${-rise}`;
    return `${rise}/${run}`;
  }
  // A full 4-variable (x1,y1,x2,y2) nested loop over -10..10 is ~194,000
  // combinations before filtering — wildly out of proportion to every
  // other skill in this file. Cap it at a volume comparable to the rest.
  let i = 0;
  const cap = 400;
  for (let x1 = -10; x1 <= 10 && i < cap; x1++) {
    for (let y1 = -10; y1 <= 10 && i < cap; y1++) {
      for (let x2 = -10; x2 <= 10 && i < cap; x2++) {
        if (x2 === x1) continue;
        for (let y2 = -10; y2 <= 10 && i < cap; y2++) {
          if ((x1 + y1 + x2 + y2) % 15 !== 0) continue;
          const [simpRise, simpRun] = simplifyFraction(y2 - y1, x2 - x1);
          const slopeText = formatSlope(simpRise, simpRun);
          // Build distractors by nudging rise/run away from the correct value, skipping any candidate
          // equal in value to the correct slope or an earlier distractor: 0/2 is the slope 0, and 2/-3 is -2/3.
          const taken: [number, number][] = [[simpRise, simpRun]];
          const distractors: string[] = [];
          const candidates: [number, number][] = [
            [-simpRise, simpRun],
            [simpRise, -simpRun],
            [simpRise + 1, simpRun],
            [simpRise - 1, simpRun],
            simpRise !== 0 ? [simpRun, simpRise] : [simpRun, 1],
            [simpRise, simpRun + 1],
            [simpRise + 2, simpRun],
          ];
          for (const [rise, run] of candidates) {
            if (distractors.length >= 3) break;
            if (taken.some(([r, u]) => r * run === rise * u)) continue;
            taken.push([rise, run]);
            distractors.push(formatSlope(rise, run));
          }
          out.push(mcChoice('math-8-slope', 'math', '8', `What is the slope of the line through (${x1}, ${y1}) and (${x2}, ${y2})?`, slopeText, distractors as [string, string, string], `Slope = (y2 - y1) / (x2 - x1) = (${y2} - ${y1}) / (${x2} - ${x1}) = ${y2 - y1}/${x2 - x1}, which simplifies to ${slopeText}.`, 'hard', ['slope', 'two-points'], i));
          i++;
        }
      }
    }
  }
}

// math-8-systems-equations: solve by substitution, y = mx + b form intersections
{
  let i = 0;
  for (let x = -10; x <= 10; x++) {
    for (let m1 = 1; m1 <= 5; m1++) {
      for (let m2 = 1; m2 <= 5; m2++) {
        if (m1 === m2) continue;
        for (let b1 = -10; b1 <= 10; b1 += 5) {
          if ((x + m1 + m2 + b1) % 7 !== 0) continue;
          // y = m1*x + b1 and y = m2*x + b2 intersect where m1*x+b1 = m2*x+b2
          const y = m1 * x + b1;
          const b2 = y - m2 * x;
          out.push(mcNumeric('math-8-systems-equations', 'math', '8', `Solve the system: y = ${m1}x ${b1 >= 0 ? '+ ' + b1 : '- ' + Math.abs(b1)} and y = ${m2}x ${b2 >= 0 ? '+ ' + b2 : '- ' + Math.abs(b2)}. What is the x-value where they intersect?`, x, `Set the equations equal: ${m1}x ${b1 >= 0 ? '+ ' + b1 : '- ' + Math.abs(b1)} = ${m2}x ${b2 >= 0 ? '+ ' + b2 : '- ' + Math.abs(b2)}. Solving gives x = ${x}.`, 'hard', ['systems-of-equations', 'substitution'], i, -200));
          i++;
        }
      }
    }
  }
  out.push(mc('math-8-systems-equations', 'math', '8', 'A system of two linear equations has exactly one solution when the lines:', ['Are parallel and do not intersect', 'Cross at one point (different slopes)', 'Are the exact same line', 'Are both horizontal lines'], 1, 'Two lines with different slopes cross at exactly one point, giving the system exactly one solution.', 'hard', ['systems-of-equations', 'vocabulary']));
  out.push(mc('math-8-systems-equations', 'math', '8', 'A system of two linear equations has NO solution when the lines are:', ['The exact same line, with equal slopes', 'Crossing at exactly one point', 'Parallel, with different y-intercepts', 'Perpendicular to each other'], 2, 'Parallel lines with different y-intercepts never meet, so the system has no solution.', 'hard', ['systems-of-equations', 'vocabulary']));
  out.push(mc('math-8-systems-equations', 'math', '8', 'A system of two linear equations has INFINITE solutions when the lines are:', ['Parallel, with different y-intercepts', 'Perpendicular to each other', 'Crossing at exactly one point', 'The same line (identical equations)'], 3, 'If both equations describe the same line, every point on that line is a solution — infinitely many.', 'hard', ['systems-of-equations', 'vocabulary']));
}

export const generatedQuestions = out;
