/**
 * Pre-K (ages 3–5): short, tap-only questions with big emoji pictures, read
 * aloud by the session page. Every choice is a picture, a numeral or a letter,
 * so a child who can't read yet can answer. Standards: none are tagged yet;
 * the reference for a later mapping is the Head Start Early Learning Outcomes
 * Framework (ELOF), preschool domains.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';

const base = { version: 1, gradeLevel: 'PK', standards: [] as string[], dok: 1 as const, difficultyTier: 'easy' as const };

export type Pic = { e: string; one: string; many: string };
export const COUNTABLE: Pic[] = [
  { e: '🐶', one: 'dog', many: 'dogs' },
  { e: '🐱', one: 'cat', many: 'cats' },
  { e: '🐟', one: 'fish', many: 'fish' },
  { e: '🍎', one: 'apple', many: 'apples' },
  { e: '⭐', one: 'star', many: 'stars' },
  { e: '🦆', one: 'duck', many: 'ducks' },
  { e: '🚗', one: 'car', many: 'cars' },
  { e: '🐝', one: 'bee', many: 'bees' },
  { e: '🐸', one: 'frog', many: 'frogs' },
  { e: '🌸', one: 'flower', many: 'flowers' },
  { e: '🍌', one: 'banana', many: 'bananas' },
  { e: '🎈', one: 'balloon', many: 'balloons' },
];

/** n copies of an emoji, in rows of 5 like a five-frame, so they're easy to count. */
export const group = (e: string, n: number) =>
  Array.from({ length: Math.ceil(n / 5) }, (_, row) => e.repeat(Math.min(5, n - row * 5))).join(' ');
const an = (word: string) => `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`;
const capitalized = (s: string) => s[0]!.toUpperCase() + s.slice(1);
export const counting = (n: number) => Array.from({ length: n }, (_, i) => i + 1).join(', ');

/** Three different numbers near n, from lo to hi. */
export function nearby(r: Rng, n: number, lo: number, hi: number): [number, number, number] {
  const close = r.shuffle([n - 1, n + 1].filter((x) => x >= lo && x <= hi));
  const far = r.shuffle([n - 2, n + 2, n - 3, n + 3].filter((x) => x >= lo && x <= hi));
  return [...close, ...far].slice(0, 3) as [number, number, number];
}

const SHAPES = [
  { e: '🔵', name: 'circle', why: 'A circle is round all the way around, with no corners.' },
  { e: '🟥', name: 'square', why: 'A square has 4 sides that are all the same, and 4 corners.' },
  { e: '🔺', name: 'triangle', why: 'A triangle has 3 sides and 3 corners.' },
  { e: '⭐', name: 'star', why: 'A star has 5 points.' },
  { e: '❤️', name: 'heart', why: 'A heart is round on top and pointy at the bottom.' },
  { e: '🔷', name: 'diamond', why: 'A diamond has 4 sides and stands on one corner.' },
];

const PATTERN_SETS = [
  ['🍎', '🍌', '🍇', '🍓'],
  ['🐶', '🐱', '🐭', '🐰'],
  ['🔵', '🟥', '🔺', '⭐'],
  ['🌞', '🌙', '⭐', '☁️'],
  ['🚗', '🚌', '🚲', '🚂'],
];
const UNITS = ['AB', 'AAB', 'ABB', 'ABC'];

// Clearly different sizes in tiers, so the biggest and smallest of four
// pictures from four tiers is never in doubt. (A car is out: it's about as
// long as an elephant.)
const SIZE_TIERS = [
  [{ e: '🐜', one: 'ant' }, { e: '🐞', one: 'ladybug' }, { e: '🫐', one: 'blueberry' }],
  [{ e: '🐭', one: 'mouse' }, { e: '🍎', one: 'apple' }, { e: '🐣', one: 'chick' }],
  [{ e: '🐱', one: 'cat' }, { e: '🐰', one: 'rabbit' }, { e: '🎒', one: 'backpack' }],
  [{ e: '🐴', one: 'horse' }, { e: '🐄', one: 'cow' }],
  [{ e: '🐘', one: 'elephant' }, { e: '🏠', one: 'house' }, { e: '🚌', one: 'bus' }],
];

// Numerals and letters that young children mix up, offered together.
const LOOKALIKE_NUMBERS: Record<number, number[]> = { 6: [9], 9: [6], 1: [7], 7: [1], 2: [5], 5: [2], 3: [8], 8: [3] };
const LOOKALIKE_UPPER = [['B', 'D', 'P', 'R'], ['M', 'N', 'W', 'V'], ['E', 'F', 'L', 'T'], ['O', 'Q', 'C', 'G'], ['I', 'L', 'T', 'J'], ['K', 'X', 'Y', 'V'], ['S', 'Z', 'N', 'U'], ['A', 'H', 'V', 'W']];
const LOOKALIKE_LOWER = [['b', 'd', 'p', 'q'], ['m', 'n', 'u', 'h'], ['a', 'o', 'e', 'c'], ['i', 'l', 'j', 't'], ['v', 'w', 'y', 'x'], ['f', 't', 'k', 'h'], ['g', 'q', 'y', 'j'], ['r', 'n', 's', 'z']];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const WORDS: { e: string; w: string; sound: string }[] = [
  { e: '🐻', w: 'bear', sound: 'b' },
  { e: '🍌', w: 'banana', sound: 'b' },
  { e: '🚌', w: 'bus', sound: 'b' },
  { e: '🐝', w: 'bee', sound: 'b' },
  { e: '🐱', w: 'cat', sound: 'k' },
  { e: '🚗', w: 'car', sound: 'k' },
  { e: '🐄', w: 'cow', sound: 'k' },
  { e: '🐶', w: 'dog', sound: 'd' },
  { e: '🦆', w: 'duck', sound: 'd' },
  { e: '🥁', w: 'drum', sound: 'd' },
  { e: '🐟', w: 'fish', sound: 'f' },
  { e: '🦊', w: 'fox', sound: 'f' },
  { e: '🐸', w: 'frog', sound: 'f' },
  { e: '🌙', w: 'moon', sound: 'm' },
  { e: '🐭', w: 'mouse', sound: 'm' },
  { e: '🐵', w: 'monkey', sound: 'm' },
  { e: '🐷', w: 'pig', sound: 'p' },
  { e: '🍕', w: 'pizza', sound: 'p' },
  { e: '🍐', w: 'pear', sound: 'p' },
  { e: '🐍', w: 'snake', sound: 's' },
  { e: '🧦', w: 'sock', sound: 's' },
  { e: '⭐', w: 'star', sound: 's' },
  { e: '🌳', w: 'tree', sound: 't' },
  { e: '🐢', w: 'turtle', sound: 't' },
  { e: '🐯', w: 'tiger', sound: 't' },
  { e: '🎩', w: 'hat', sound: 'h' },
  { e: '🐴', w: 'horse', sound: 'h' },
  { e: '🏠', w: 'house', sound: 'h' },
];

const RHYMES: { e: string; w: string }[][] = [
  [{ e: '🐱', w: 'cat' }, { e: '🎩', w: 'hat' }, { e: '🦇', w: 'bat' }],
  [{ e: '🐶', w: 'dog' }, { e: '🐸', w: 'frog' }, { e: '🪵', w: 'log' }],
  [{ e: '🐝', w: 'bee' }, { e: '🌳', w: 'tree' }],
  [{ e: '⭐', w: 'star' }, { e: '🚗', w: 'car' }],
  [{ e: '🍰', w: 'cake' }, { e: '🐍', w: 'snake' }],
  [{ e: '🐻', w: 'bear' }, { e: '🍐', w: 'pear' }, { e: '🪑', w: 'chair' }],
  [{ e: '🌙', w: 'moon' }, { e: '🥄', w: 'spoon' }, { e: '🎈', w: 'balloon' }],
  [{ e: '🐭', w: 'mouse' }, { e: '🏠', w: 'house' }],
  [{ e: '🐐', w: 'goat' }, { e: '⛵', w: 'boat' }, { e: '🧥', w: 'coat' }],
  [{ e: '🦊', w: 'fox' }, { e: '📦', w: 'box' }, { e: '🧦', w: 'socks' }],
  [{ e: '🐟', w: 'fish' }, { e: '🍽️', w: 'dish' }],
  [{ e: '🕐', w: 'clock' }, { e: '🪨', w: 'rock' }],
];

const SOUNDS = [
  { e: '🐄', one: 'cow', says: 'moo' },
  { e: '🐶', one: 'dog', says: 'woof' },
  { e: '🐱', one: 'cat', says: 'meow' },
  { e: '🐷', one: 'pig', says: 'oink' },
  { e: '🦆', one: 'duck', says: 'quack' },
  { e: '🐑', one: 'sheep', says: 'baa' },
  { e: '🐴', one: 'horse', says: 'neigh' },
  { e: '🦁', one: 'lion', says: 'roar' },
  { e: '🐸', one: 'frog', says: 'ribbit' },
  { e: '🦉', one: 'owl', says: 'hoot' },
  { e: '🐝', one: 'bee', says: 'buzz' },
  { e: '🐍', one: 'snake', says: 'hiss' },
];
const FLYERS = [{ e: '🐦', one: 'bird' }, { e: '🦋', one: 'butterfly' }, { e: '🦉', one: 'owl' }, { e: '🐝', one: 'bee' }, { e: '🦅', one: 'eagle' }];
const SWIMMERS = [{ e: '🐟', one: 'fish' }, { e: '🐙', one: 'octopus' }, { e: '🐳', one: 'whale' }, { e: '🦈', one: 'shark' }, { e: '🐬', one: 'dolphin' }];
const LANDERS = [{ e: '🐶', one: 'dog' }, { e: '🐱', one: 'cat' }, { e: '🐄', one: 'cow' }, { e: '🐷', one: 'pig' }, { e: '🐴', one: 'horse' }, { e: '🐘', one: 'elephant' }, { e: '🐰', one: 'rabbit' }, { e: '🦁', one: 'lion' }];

const FEELINGS = [
  { e: '😀', name: 'happy' },
  { e: '😢', name: 'sad' },
  { e: '😠', name: 'angry' },
  { e: '😴', name: 'sleepy' },
  { e: '😮', name: 'surprised' },
  { e: '😨', name: 'scared' },
  { e: '😜', name: 'silly' },
];
const LOOK_ALIKE_FACES = [['surprised', 'scared']];

// Each story with the feeling it fits, and feelings it could also fit, which
// are never offered as wrong choices.
const STORIES = [
  { story: 'You get a present.', feel: 'happy', also: ['surprised', 'silly'] },
  { story: 'Your ice cream falls on the floor.', feel: 'sad', also: ['angry', 'surprised'] },
  { story: 'It is late and you need to go to bed.', feel: 'sleepy', also: ['sad', 'angry'] },
  { story: 'A friend takes your toy and will not give it back.', feel: 'angry', also: ['sad', 'surprised'] },
  { story: 'A big dog barks at you.', feel: 'scared', also: ['surprised'] },
  { story: 'You play with your best friend.', feel: 'happy', also: ['silly'] },
  { story: 'You make a funny face in the mirror.', feel: 'silly', also: ['happy'] },
  { story: 'Your friend moves far away.', feel: 'sad', also: ['angry'] },
  { story: 'You hear a loud bang.', feel: 'surprised', also: ['scared'] },
  { story: 'You stay up very late at a party.', feel: 'sleepy', also: ['happy', 'silly'] },
];

export const preKFamilies: ItemFamily[] = [
  {
    ...base,
    skillId: 'math-PK-count',
    subject: 'math',
    id: 'math-PK-count.how-many',
    tags: ['counting'],
    generate(r): FamilyItem {
      const t = r.pick(COUNTABLE);
      const n = r.int(0, 4) < 3 ? r.int(1, 5) : r.int(6, 10);
      const [a, b, c] = nearby(r, n, 1, 10);
      return {
        type: 'multiple_choice',
        prompt: `How many ${t.many}? ${group(t.e, n)}`,
        correct: String(n),
        wrong: [String(a), String(b), String(c)],
        explanation: `Count each ${t.one} one time: ${counting(n)}. There ${n === 1 ? 'is 1' : `are ${n}`}.`,
        hint: 'Touch each one as you count.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-PK-count',
    subject: 'math',
    id: 'math-PK-count.find-group',
    tags: ['counting'],
    generate(r): FamilyItem {
      const t = r.pick(COUNTABLE);
      const n = r.int(1, 8);
      const [a, b, c] = nearby(r, n, 1, 10);
      return {
        type: 'multiple_choice',
        prompt: `Which group has ${n} ${n === 1 ? t.one : t.many}?`,
        correct: group(t.e, n),
        wrong: [group(t.e, a), group(t.e, b), group(t.e, c)],
        explanation: `Count them: ${counting(n)}. That group has ${n}.`,
        hint: 'Count each group.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-PK-more-fewer',
    subject: 'math',
    id: 'math-PK-more-fewer.most',
    tags: ['comparing'],
    generate(r): FamilyItem {
      // The groups are in the prompt and the choices are single pictures, so
      // the right choice is never the longest one on screen.
      const kinds = r.shuffle(COUNTABLE).slice(0, 4);
      const sizes = r.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 4);
      const most = r.int(0, 1) === 0;
      const pick = sizes.indexOf(most ? Math.max(...sizes) : Math.min(...sizes));
      const answer = kinds[pick]!;
      return {
        type: 'multiple_choice',
        // One unbroken run per kind: a five-frame break would look like a separate group here.
        prompt: `Which has the ${most ? 'most' : 'fewest'}? ${kinds.map((k, i) => k.e.repeat(sizes[i]!)).join(' · ')}`,
        correct: answer.e,
        wrong: kinds.filter((_, i) => i !== pick).map((k) => k.e) as [string, string, string],
        explanation: `There ${sizes[pick] === 1 ? `is 1 ${answer.one}` : `are ${sizes[pick]} ${answer.many}`}. Each of the others has ${most ? 'fewer' : 'more'}.`,
        hint: `Count each kind. Which number is the ${most ? 'biggest' : 'smallest'}?`,
      };
    },
  },
  {
    ...base,
    skillId: 'math-PK-shapes',
    subject: 'math',
    id: 'math-PK-shapes.find-shape',
    tags: ['shapes'],
    generate(r): FamilyItem {
      const [target, ...others] = r.shuffle(SHAPES);
      return {
        type: 'multiple_choice',
        prompt: `Which one is ${an(target!.name)}?`,
        correct: target!.e,
        wrong: others.slice(0, 3).map((s) => s.e) as [string, string, string],
        explanation: target!.why,
        hint: 'Look at the sides and the corners.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-PK-shapes',
    subject: 'math',
    id: 'math-PK-shapes.corners',
    tags: ['shapes'],
    generate(r): FamilyItem {
      const shape = r.pick([
        { e: '🔺', name: 'triangle', corners: 3 },
        { e: '🟥', name: 'square', corners: 4 },
        { e: '🔵', name: 'circle', corners: 0 },
      ]);
      const wrong = r.shuffle([0, 1, 2, 3, 4, 5, 6].filter((n) => n !== shape.corners)).slice(0, 3).map(String) as [string, string, string];
      return {
        type: 'multiple_choice',
        prompt: `How many corners? ${shape.e}`,
        correct: String(shape.corners),
        wrong,
        explanation: shape.corners === 0 ? 'A circle is round, so it has no corners: 0.' : `Count the pointy corners: ${counting(shape.corners)}. ${capitalized(an(shape.name))} has ${shape.corners}.`,
        hint: 'Touch each pointy corner as you count.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-PK-patterns',
    subject: 'math',
    id: 'math-PK-patterns.next',
    tags: ['patterns'],
    generate(r): FamilyItem {
      const set = r.shuffle(r.pick(PATTERN_SETS));
      const unit = r.pick(UNITS).split('').map((k) => set[k.charCodeAt(0) - 65]!);
      const shown = r.int(unit.length + 2, 2 * unit.length + 1);
      const row = Array.from({ length: shown }, (_, i) => unit[i % unit.length]!);
      const next = unit[shown % unit.length]!;
      const used = [...new Set(unit)];
      const wrong = [...used.filter((e) => e !== next), ...set.filter((e) => !used.includes(e))].slice(0, 3) as [string, string, string];
      return {
        type: 'multiple_choice',
        prompt: `What comes next? ${row.join(' ')} ❓`,
        correct: next,
        wrong,
        explanation: `The pattern repeats ${unit.join(' ')}, so next comes ${next}.`,
        hint: 'Say the pattern out loud. What part repeats?',
      };
    },
  },
  {
    ...base,
    skillId: 'math-PK-sizes',
    subject: 'math',
    id: 'math-PK-sizes.biggest',
    tags: ['measurement', 'size'],
    generate(r): FamilyItem {
      const tiers = r.shuffle([0, 1, 2, 3, 4]).slice(0, 4);
      const things = tiers.map((t) => ({ tier: t, ...r.pick(SIZE_TIERS[t]!) }));
      const biggest = r.int(0, 1) === 0;
      const answer = things.reduce((x, y) => ((biggest ? y.tier > x.tier : y.tier < x.tier) ? y : x));
      const rest = things.filter((t) => t !== answer);
      return {
        type: 'multiple_choice',
        prompt: biggest ? 'Which one is the biggest?' : 'Which one is the smallest?',
        correct: answer.e,
        wrong: rest.map((t) => t.e) as [string, string, string],
        explanation: `${capitalized(an(answer.one))} is ${biggest ? 'bigger' : 'smaller'} than ${rest.map((t) => an(t.one)).slice(0, -1).join(', ')} or ${an(rest[rest.length - 1]!.one)}.`,
        hint: 'Think about how big each one really is.',
      };
    },
  },
  {
    ...base,
    skillId: 'math-PK-numbers',
    subject: 'math',
    id: 'math-PK-numbers.find-number',
    tags: ['numerals'],
    generate(r): FamilyItem {
      const n = r.int(0, 10);
      const pool = r.shuffle(Array.from({ length: 11 }, (_, i) => i).filter((x) => x !== n));
      const wrong = [...new Set([...(LOOKALIKE_NUMBERS[n] ?? []), ...pool])].filter((x) => x !== n).slice(0, 3).map(String) as [string, string, string];
      return {
        type: 'multiple_choice',
        prompt: `Find the number ${n}.`,
        correct: String(n),
        wrong,
        explanation: `This is ${n}.${n > 0 ? ` It means ${n === 1 ? 'one thing' : `${n} things`}: ${group('🟣', n)}` : ' It means none at all.'}`,
        hint: 'Look carefully at the shape of each number.',
      };
    },
  },
  {
    ...base,
    skillId: 'ela-PK-letters',
    subject: 'ela',
    id: 'ela-PK-letters.find-letter',
    tags: ['letters'],
    generate(r): FamilyItem {
      const lower = r.int(0, 1) === 0;
      const target = r.pick(ALPHABET);
      const shown = lower ? target.toLowerCase() : target;
      const lookalikes = (lower ? LOOKALIKE_LOWER : LOOKALIKE_UPPER).find((g) => g.includes(shown)) ?? [];
      const pool = r.shuffle(ALPHABET.map((l) => (lower ? l.toLowerCase() : l)));
      const wrong = [...new Set([...r.shuffle(lookalikes), ...pool])].filter((l) => l !== shown).slice(0, 3) as [string, string, string];
      return {
        type: 'multiple_choice',
        prompt: lower ? `Find the small letter ${shown}.` : `Find the big letter ${shown}.`,
        correct: shown,
        wrong,
        explanation: `This is the ${lower ? 'small' : 'big'} letter ${shown}.`,
        hint: 'Look at the lines and curves in each letter.',
      };
    },
  },
  {
    ...base,
    skillId: 'ela-PK-sounds',
    subject: 'ela',
    id: 'ela-PK-sounds.same-start',
    tags: ['phonological-awareness', 'beginning-sounds'],
    generate(r): FamilyItem {
      const target = r.pick(WORDS);
      const match = r.pick(WORDS.filter((w) => w.sound === target.sound && w.w !== target.w));
      const others = r.shuffle(WORDS.filter((w) => w.sound !== target.sound));
      // Three wrong choices that start with three different sounds.
      const wrong: typeof WORDS = [];
      for (const w of others) if (wrong.length < 3 && !wrong.some((x) => x.sound === w.sound)) wrong.push(w);
      const show = (w: (typeof WORDS)[number]) => `${w.e} ${w.w}`;
      return {
        type: 'multiple_choice',
        prompt: `Which one starts with the same sound as ${target.w}? ${target.e}`,
        correct: show(match),
        wrong: wrong.map(show) as [string, string, string],
        explanation: `${capitalized(target.w)} and ${match.w} start with the same sound.`,
        hint: `Say ${target.w} slowly. Listen to the very first sound.`,
      };
    },
  },
  {
    ...base,
    skillId: 'ela-PK-rhymes',
    subject: 'ela',
    id: 'ela-PK-rhymes.rhymes-with',
    tags: ['phonological-awareness', 'rhyming'],
    generate(r): FamilyItem {
      const g = r.pick(RHYMES);
      const [target, match] = r.shuffle(g);
      const wrong = r
        .shuffle(RHYMES.filter((x) => x !== g))
        .slice(0, 3)
        .map((x) => r.pick(x));
      const show = (w: { e: string; w: string }) => `${w.e} ${w.w}`;
      return {
        type: 'multiple_choice',
        prompt: `Which one rhymes with ${target!.w}? ${target!.e}`,
        correct: show(match!),
        wrong: wrong.map(show) as [string, string, string],
        explanation: `${capitalized(target!.w)} and ${match!.w} rhyme: they sound the same at the end.`,
        hint: `Say ${target!.w}, then say each word. Which ends the same way?`,
      };
    },
  },
  {
    ...base,
    skillId: 'science-PK-animals',
    subject: 'science',
    id: 'science-PK-animals.sounds',
    tags: ['animals'],
    generate(r): FamilyItem {
      const [target, ...others] = r.shuffle(SOUNDS);
      return {
        type: 'multiple_choice',
        prompt: `Which animal says "${target!.says}"?`,
        correct: target!.e,
        wrong: others.slice(0, 3).map((a) => a.e) as [string, string, string],
        explanation: `${capitalized(an(target!.one))} says "${target!.says}"!`,
        hint: 'Make each animal sound. Which one matches?',
      };
    },
  },
  {
    ...base,
    skillId: 'science-PK-animals',
    subject: 'science',
    id: 'science-PK-animals.where-they-live',
    tags: ['animals'],
    generate(r): FamilyItem {
      const fly = r.int(0, 1) === 0;
      const target = r.pick(fly ? FLYERS : SWIMMERS);
      const others = r.shuffle(LANDERS).slice(0, 3);
      return {
        type: 'multiple_choice',
        prompt: fly ? 'Which one can fly?' : 'Which one lives in water?',
        correct: target.e,
        wrong: others.map((a) => a.e) as [string, string, string],
        explanation: fly ? `${capitalized(an(target.one))} can fly. The others walk on land.` : `${capitalized(an(target.one))} lives in the water. The others live on land.`,
        hint: fly ? 'Which one has wings?' : 'Which one can swim all day?',
      };
    },
  },
  {
    ...base,
    skillId: 'social_studies-PK-feelings',
    subject: 'social_studies',
    // Family ids can't contain '_', the question id's separator.
    id: 'social-studies-PK-feelings.faces',
    tags: ['feelings', 'social-emotional'],
    generate(r): FamilyItem {
      const [target, ...rest] = r.shuffle(FEELINGS);
      // Surprised and scared faces look too alike to tell apart at this age.
      const others = rest.filter((f) => !LOOK_ALIKE_FACES.some((pair) => pair.includes(f.name) && pair.includes(target!.name)));
      return {
        type: 'multiple_choice',
        prompt: `Which face looks ${target!.name}?`,
        correct: target!.e,
        wrong: others.slice(0, 3).map((f) => f.e) as [string, string, string],
        explanation: `This face looks ${target!.name}. Everyone feels ${target!.name} sometimes.`,
        hint: 'Look at the eyes and the mouth.',
      };
    },
  },
  {
    ...base,
    skillId: 'social_studies-PK-feelings',
    subject: 'social_studies',
    id: 'social-studies-PK-feelings.how-would-you-feel',
    tags: ['feelings', 'social-emotional'],
    generate(r): FamilyItem {
      const s = r.pick(STORIES);
      const target = FEELINGS.find((f) => f.name === s.feel)!;
      const others = r.shuffle(FEELINGS.filter((f) => f.name !== s.feel && !s.also.includes(f.name))).slice(0, 3);
      return {
        type: 'multiple_choice',
        prompt: `${s.story} How might you feel?`,
        correct: target.e,
        wrong: others.map((f) => f.e) as [string, string, string],
        explanation: `You might feel ${s.feel}. All feelings are okay, and it helps to say how you feel.`,
        hint: 'Think about a time this happened to you.',
      };
    },
  },
];
