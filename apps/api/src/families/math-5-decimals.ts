/**
 * Grade 5 place value, built to the item specs in content/specs/math/5/NBT.md:
 * - math-5-powers-of-ten: CCSS 5.NBT.A.1 and 5.NBT.A.2;
 * - math-5-decimal-place-value: CCSS 5.NBT.A.3 and 5.NBT.A.4.
 * Numbers are kept as whole numbers of their smallest place (34.702 is 34702
 * thousandths), so no answer depends on floating-point rounding. Wrong
 * options come from the misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { Rng } from './rng.js';
import { withCommas } from './math-4-place-value.js';

const NBT1 = 'CCSS.MATH.CONTENT.5.NBT.A.1';
const NBT2 = 'CCSS.MATH.CONTENT.5.NBT.A.2';
const NBT3 = 'CCSS.MATH.CONTENT.5.NBT.A.3';
const NBT4 = 'CCSS.MATH.CONTENT.5.NBT.A.4';

const powers = { version: 1, skillId: 'math-5-powers-of-ten', subject: 'math' as const, gradeLevel: '5' };
const decimals = { version: 1, skillId: 'math-5-decimal-place-value', subject: 'math' as const, gradeLevel: '5' };

/** m ÷ 10^p, written the usual way: decimal(34702, 3) = "34.702", decimal(5, 2) = "0.05", decimal(34, -2) = "3,400". */
export function decimal(m: number, p: number, keepPlaces = false): string {
  if (p <= 0) return withCommas(m * 10 ** -p);
  const digits = String(m).padStart(p + 1, '0');
  const whole = withCommas(Number(digits.slice(0, -p)));
  const frac = keepPlaces ? digits.slice(-p) : digits.slice(-p).replace(/0+$/, '');
  return frac ? `${whole}.${frac}` : whole;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** 10³ for k = 3. */
export const power = (k: number) => `10${[...String(k)].map((c) => SUPERSCRIPT[Number(c)]).join('')}`;

/** Places by exponent: 0 is the ones place, -1 tenths, 2 hundreds. */
const PLACE: Record<number, string> = {
  5: 'hundred thousands',
  4: 'ten thousands',
  3: 'thousands',
  2: 'hundreds',
  1: 'tens',
  0: 'ones',
  [-1]: 'tenths',
  [-2]: 'hundredths',
  [-3]: 'thousandths',
};

/** What digit d is worth in the place with exponent e: 0.04 for d = 4, e = -2. */
const worth = (d: number, e: number) => decimal(d, -e);

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** A whole number below a million in words, without "and", which names the decimal point: 6042 → "six thousand forty-two". */
export function words(n: number): string {
  if (n >= 1000) return `${words(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${words(n % 1000)}` : ''}`;
  if (n >= 100) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${words(n % 100)}` : ''}`;
  if (n >= 20) return `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ''}`;
  return ONES[n]!;
}

const UNIT = ['', 'tenth', 'hundredth', 'thousandth'];
/** "forty-two thousandths", "one hundredth". */
const fractionWords = (n: number, places: number) => `${words(n)} ${UNIT[places]}${n === 1 ? '' : 's'}`;

/** A digit from 0 to 9 other than the ones listed. */
const digitExcept = (r: Rng, ...not: number[]) => r.pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => !not.includes(x)));

/** The place-value form, "3 × 10 + 4 × 1 + 7 × (1/10) + 2 × (1/1000)", of digits keyed by exponent. */
function expanded(digits: Map<number, number>): string {
  const factor = (e: number) => (e >= 0 ? withCommas(10 ** e) : `(1/${10 ** -e})`);
  return [...digits]
    .filter(([, d]) => d !== 0)
    .sort(([a], [b]) => b - a)
    .map(([e, d]) => `${d} × ${factor(e)}`)
    .join(' + ');
}

/** Digits keyed by exponent, of a number given in thousandths. */
function digitsOf(thousandths: number): Map<number, number> {
  const out = new Map<number, number>();
  [...String(thousandths)].reverse().forEach((c, i) => out.set(i - 3, Number(c)));
  return out;
}

const valueOf = (digits: Map<number, number>) => [...digits].reduce((sum, [e, d]) => sum + d * 10 ** (e + 3), 0);

export const decimalFamilies: ItemFamily[] = [
  {
    ...powers,
    id: 'math-5-powers-of-ten.ten-times-tenth',
    standards: [NBT1],
    dok: 2,
    difficultyTier: 'medium',
    tags: ['place-value', 'decimals'],
    generate(r): FamilyItem {
      // A number with 1 to 3 whole digits and 1 to 3 decimal places, holding
      // the digit d in two places, at least one of them after the point.
      const wholeLength = r.int(1, 3);
      const places = r.int(1, 3);
      const top = wholeLength - 1;
      const g = r.pick([1, 1, 1, 1, 2, 2, 3].filter((x) => x <= top + places));
      const low = r.int(-places, Math.min(-1, top - g));
      const high = low + g;
      const d = r.int(1, 9);
      let m = 0;
      for (let e = top; e >= -places; e--) {
        const digit = e === high || e === low ? d : e === top && top > 0 ? digitExcept(r, d, 0) : e === -places ? digitExcept(r, d, 0) : digitExcept(r, d);
        m = m * 10 + digit;
      }
      const n = decimal(m, places);
      const ratio = withCommas(10 ** g);
      const [big, small] = [worth(d, high), worth(d, low)];
      const where = `The first ${d} is in the ${PLACE[high]} place, so it is worth ${big}. The second ${d} is in the ${PLACE[low]} place, so it is worth ${small}.`;
      if (r.int(0, 1) === 0) {
        return {
          type: 'multiple_choice',
          prompt: `In ${n}, the first ${d} is worth how many times as much as the second ${d}?`,
          correct: `${ratio} times as much`,
          wrong: [...[10, 100, 1000].filter((x) => x !== 10 ** g).map((x) => `${withCommas(x)} times as much`), `1/${10 ** g} as much`] as [string, string, string],
          explanation: `${where} ${big} is ${ratio} times as much as ${small}, because ${ratio} × ${small} = ${big}.`,
          hint: `Name the place of each ${d}. What is each one worth?`,
        };
      }
      return {
        type: 'multiple_choice',
        prompt: `In ${n}, the second ${d} is worth what fraction of the first ${d}?`,
        correct: `1/${10 ** g} of it`,
        wrong: [...[10, 100, 1000].filter((x) => x !== 10 ** g).map((x) => `1/${x} of it`), `${ratio} times it`] as [string, string, string],
        explanation: `${where} ${small} is 1/${10 ** g} of ${big}, because ${big} ÷ ${ratio} = ${small}.`,
        hint: `Name the place of each ${d}. What is each one worth?`,
      };
    },
  },
  {
    ...powers,
    id: 'math-5-powers-of-ten.move-the-point',
    standards: [NBT2],
    dok: 1,
    difficultyTier: 'medium',
    tags: ['place-value', 'decimals', 'powers-of-ten'],
    generate(r): FamilyItem {
      // Every option stays within ten-thousandths and a million, and the answer within thousandths.
      const times = r.int(0, 1) === 0;
      const p = times ? r.int(1, 3) : r.int(0, 2);
      const k = r.int(1, times ? Math.min(3, 4 - p) : 3 - p);
      const most = Math.max(k + 1 - p, k - p, 0);
      const length = r.int(2, Math.min(4, 6 - most));
      const m = r.int(1, 9) * 10 ** (length - 1) + (length > 2 ? 10 * r.int(0, 9) : 0) + r.int(1, 9);
      const x = decimal(m, p);
      const by = k === 1 || r.int(0, 1) === 0 ? withCommas(10 ** k) : power(k);
      const shift = (s: number) => decimal(m, times ? p - s : p + s);
      const away = (s: number) => decimal(m, times ? p + s : p - s);
      const answer = shift(k);
      const op = times ? '×' : '÷';
      const plain = withCommas(10 ** k);
      const asPower = by === plain ? '' : `${by} is ${plain}. `;
      return {
        type: 'multiple_choice',
        prompt: `${x} ${op} ${by} = ?`,
        correct: answer,
        wrong: [shift(k - 1), shift(k + 1), away(k)] as [string, string, string],
        explanation: `${asPower}${times ? 'Multiplying' : 'Dividing'} by ${plain} moves each digit ${k} place${k === 1 ? '' : 's'} to the ${times ? 'left' : 'right'}, so ${x} ${op} ${plain} = ${answer}.`,
        hint: `${times ? 'Multiplying' : 'Dividing'} by ${plain}: does each digit move left or right, and how many places?`,
      };
    },
  },
  {
    ...powers,
    id: 'math-5-powers-of-ten.zeros',
    standards: [NBT2],
    dok: 1,
    difficultyTier: 'easy',
    tags: ['powers-of-ten', 'exponents'],
    generate(r): FamilyItem {
      const k = r.int(1, 4);
      const a = r.int(0, 2) === 0 ? 10 * r.int(1, 9) : r.int(2, 99);
      const product = a * 10 ** k;
      const plain = withCommas(10 ** k);
      const fromA = a % 10 === 0 ? 1 : 0;
      if (r.int(0, 1) === 0) {
        return {
          type: 'fill_blank',
          prompt: `${a} × ${power(k)} = ?`,
          answer: product,
          explanation: `${power(k)} is ${plain}, a 1 followed by ${k} zero${k === 1 ? '' : 's'}. So ${a} × ${power(k)} = ${a} × ${plain} = ${withCommas(product)}.`,
          hint: `Write ${power(k)} out as a number first.`,
        };
      }
      const zeros = fromA + k;
      return {
        type: 'fill_blank',
        prompt: `How many zeros does the product ${a} × ${power(k)} end with?`,
        answer: zeros,
        explanation:
          fromA === 1
            ? `${power(k)} is ${plain}, and ${a} × ${plain} = ${withCommas(product)}. That ends in ${zeros} zeros: 1 from ${a} and ${k} from ${power(k)}.`
            : `${power(k)} is ${plain}, and ${a} × ${plain} = ${withCommas(product)}. That ends in ${zeros} zero${zeros === 1 ? '' : 's'}, one for each 10 in ${power(k)}.`,
        hint: `Write ${power(k)} out as a number, then multiply.`,
      };
    },
  },
  {
    ...powers,
    id: 'math-5-powers-of-ten.exponents',
    standards: [NBT2],
    dok: 1,
    difficultyTier: 'easy',
    tags: ['powers-of-ten', 'exponents'],
    generate(r): FamilyItem {
      const kind = r.int(0, 5);
      if (kind === 0) {
        const k = r.int(3, 6);
        return {
          type: 'multiple_choice',
          prompt: `Which is the same as ${Array.from({ length: k }, () => '10').join(' × ')}?`,
          correct: power(k),
          wrong: [power(k - 1), power(k + 1), String(10 * k)] as [string, string, string],
          explanation: `There are ${k} factors of 10, so the exponent is ${k}: the product is ${power(k)}, which is ${withCommas(10 ** k)}.`,
          hint: 'Count how many 10s are multiplied.',
        };
      }
      if (kind === 1) {
        const k = r.int(2, 5);
        return {
          type: 'multiple_choice',
          prompt: `What is ${power(k)} written as a whole number?`,
          correct: withCommas(10 ** k),
          wrong: [withCommas(10 ** (k - 1)), withCommas(10 ** (k + 1)), String(10 * k)] as [string, string, string],
          explanation: `${power(k)} means ${Array.from({ length: k }, () => '10').join(' × ')}, which is a 1 followed by ${k} zeros: ${withCommas(10 ** k)}.`,
          hint: `${power(k)} means 10 multiplied by itself how many times?`,
        };
      }
      const k = r.int(2, 4);
      let a = r.int(1, 99);
      while (a % 10 === 0) a = r.int(1, 99);
      const n = a * 10 ** k;
      return {
        type: 'multiple_choice',
        prompt: `Which is the same as ${withCommas(n)}?`,
        correct: `${a} × ${power(k)}`,
        wrong: [`${a} × ${power(k - 1)}`, `${a} × ${power(k + 1)}`, `${a} × ${10 * k}`] as [string, string, string],
        explanation: `${power(k)} is ${withCommas(10 ** k)}, so ${a} × ${power(k)} = ${a} × ${withCommas(10 ** k)} = ${withCommas(n)}.`,
        hint: `How many zeros are at the end of ${withCommas(n)}?`,
      };
    },
  },
  {
    ...decimals,
    id: 'math-5-decimal-place-value.read-write',
    standards: [NBT3],
    dok: 1,
    difficultyTier: 'easy',
    tags: ['decimals', 'number-names'],
    generate(r): FamilyItem {
      const w = r.int(1, 99);
      if (r.int(0, 1) === 0) {
        // A decimal part that needs a zero to hold a place: 6.042, 6.07.
        const u = r.int(2, 3);
        let n = r.int(1, 10 ** (u - 1) - 1);
        while (n % 10 === 0) n = r.int(1, 10 ** (u - 1) - 1);
        const right = decimal(w * 10 ** u + n, u);
        const packed = decimal(w * 10 ** String(n).length + n, String(n).length);
        return {
          type: 'multiple_choice',
          prompt: `A number is read out loud as ${words(w)} and ${fractionWords(n, u)}. Which is the number?`,
          correct: right,
          wrong: [packed, decimal(w * 10 ** (u + 1) + n, u + 1), withCommas(w * 10 ** u + n)] as [string, string, string],
          explanation: `"And" marks the decimal point, so the whole number is ${w}. ${fractionWords(n, u)[0]!.toUpperCase()}${fractionWords(n, u).slice(1)} ends in the ${PLACE[-u]} place, ${u} places after the point, so it is ${decimal(n, u)}. Together: ${right}.`,
          hint: `Which place does the last digit go in? Count the places after the point.`,
        };
      }
      const u = r.int(2, 3);
      let n = r.int(1, 10 ** u - 1);
      while (n % 10 === 0 || n === w) n = r.int(1, 10 ** u - 1);
      const x = decimal(w * 10 ** u + n, u);
      return {
        type: 'multiple_choice',
        prompt: `How do you say ${x} in words?`,
        correct: `${words(w)} and ${fractionWords(n, u)}`,
        wrong: [`${words(w)} and ${fractionWords(n, u - 1)}`, words(w * 10 ** u + n), `${words(n)} and ${fractionWords(w, u)}`] as [string, string, string],
        explanation: `Say the whole number, ${words(w)}, then "and" for the point. The last digit of ${x} is in the ${PLACE[-u]} place, so read the digits after the point as ${fractionWords(n, u)}.`,
        hint: `What place is the last digit in?`,
      };
    },
  },
  {
    ...decimals,
    id: 'math-5-decimal-place-value.expanded-form',
    standards: [NBT3],
    dok: 2,
    difficultyTier: 'medium',
    tags: ['decimals', 'expanded-form'],
    generate(r): FamilyItem {
      // A decimal part with a zero holding a place: x.a0b, x.0ab, x.00a or x.0a.
      for (;;) {
        const w = r.int(1, 99);
        const [a, b] = [r.int(1, 9), r.int(1, 9)];
        const pattern = r.int(0, 3);
        const frac = [[a, 0, b], [0, a, b], [0, 0, a], [0, a]][pattern]!;
        const digitsAt = (fracDigits: number[], whole = w) => {
          const out = digitsOf(whole * 1000);
          fracDigits.forEach((d, i) => out.set(-1 - i, d));
          return out;
        };
        const right = digitsAt(frac);
        const packed = digitsAt(frac.filter((d) => d !== 0));
        const left = new Map([...right].map(([e, d]) => [e + 1, d]));
        // The zero in the wrong place, or, for x.0a, every digit one place right.
        const misplaced = pattern === 0 ? digitsAt([0, a, b]) : pattern === 1 ? digitsAt([a, 0, b]) : pattern === 2 ? digitsAt([0, a]) : new Map([...right].map(([e, d]) => [e - 1, d]));
        const all = [right, packed, left, misplaced];
        if (new Set(all.map(valueOf)).size !== 4) continue;
        const show = (digits: Map<number, number>) => decimal(valueOf(digits), 3);
        const x = show(right);
        if (r.int(0, 1) === 0) {
          return {
            type: 'multiple_choice',
            prompt: `Which shows ${x} in expanded form?`,
            correct: expanded(right),
            wrong: [packed, left, misplaced].map(expanded) as [string, string, string],
            explanation: `Write each digit of ${x} times the value of its place: ${expanded(right)}. A 0 holds a place: it gets no term, but the digits after it keep their own places.`,
            hint: `What place is each digit of ${x} in? Name the place of the last digit first.`,
          };
        }
        return {
          type: 'multiple_choice',
          prompt: `What number is ${expanded(right)}?`,
          correct: x,
          wrong: [packed, left, misplaced].map(show) as [string, string, string],
          explanation: `Put each digit in its place: ${[...right].filter(([, d]) => d !== 0).sort(([p], [q]) => q - p).map(([e, d]) => `${d} ${PLACE[e]!.replace(/s$/, d === 1 ? '' : 's')}`).join(', ')}. A place with no term gets a 0, so the number is ${x}.`,
          hint: 'Which place does each term stand for? Write a 0 in any place that has no term.',
        };
      }
    },
  },
  {
    ...decimals,
    id: 'math-5-decimal-place-value.compare',
    standards: [NBT3],
    dok: 2,
    difficultyTier: 'medium',
    tags: ['decimals', 'compare'],
    generate(r): FamilyItem {
      const w = r.int(0, 20);
      if (r.int(0, 1) === 0) {
        // One number in tenths, one in hundredths and two in thousandths, so the longest isn't always the greatest.
        for (;;) {
          const tenths = 100 * r.int(1, 9);
          const hundredths = 10 * r.int(1, 99);
          const t1 = r.int(1, 999);
          const t2 = r.int(1, 999);
          const values = [tenths, hundredths, t1, t2];
          if (hundredths % 100 === 0 || t1 % 10 === 0 || t2 % 10 === 0 || new Set(values).size !== 4) continue;
          const greatest = r.int(0, 1) === 0;
          const target = greatest ? Math.max(...values) : Math.min(...values);
          const show = (v: number) => decimal(w * 1000 + v, 3);
          return {
            type: 'multiple_choice',
            prompt: `Which number is the ${greatest ? 'greatest' : 'least'}?`,
            correct: show(target),
            wrong: values.filter((v) => v !== target).map(show) as [string, string, string],
            explanation: `All four have the same whole-number part, ${w}, so compare the digits after the point, place by place from the tenths. Writing each in thousandths helps: ${values
              .map((v) => `${show(v)} is ${w ? `${w} and ` : ''}${v} thousandths`)
              .join(', ')}. The ${greatest ? 'greatest' : 'least'} is ${show(target)}.`,
            hint: 'Write a 0 at the end of the shorter numbers so that all four have 3 places after the point.',
          };
        }
      }
      // Two decimals with different numbers of places; sometimes the same amount.
      for (;;) {
        const pa = r.int(1, 2);
        const pb = r.int(pa + 1, 3);
        let a = r.int(1, 10 ** pa - 1);
        while (a % 10 === 0) a = r.int(1, 10 ** pa - 1);
        const same = r.int(0, 5) === 0;
        const b = same ? a * 10 ** (pb - pa) : r.int(1, 10 ** pb - 1);
        if (!same && (b % 10 === 0 || b === a * 10 ** (pb - pa))) continue;
        const [x, y] = r.shuffle([decimal(w * 10 ** pa + a, pa), decimal(w * 10 ** pb + b, pb, true)]) as [string, string];
        const [vx, vy] = [x, y].map((s) => Math.round(Number(s.replace(/,/g, '')) * 1000)) as [number, number];
        const rel = vx > vy ? '>' : vx < vy ? '<' : '=';
        const why =
          rel === '='
            ? `${x} and ${y} are the same amount: zeros at the end of a decimal don't change its value.`
            : `Write both with 3 places after the point: ${decimal(vx, 3, true)} and ${decimal(vy, 3, true)}. Compare place by place from the left: ${rel === '>' ? `${x} is greater` : `${y} is greater`}.`;
        return {
          type: 'multiple_choice',
          prompt: `Compare ${x} and ${y}. Which is true?`,
          correct: `${x} ${rel} ${y}`,
          wrong: [...['>', '<', '='].filter((s) => s !== rel).map((s) => `${x} ${s} ${y}`), 'They can’t be compared, because they have different numbers of digits.'] as [string, string, string],
          explanation: `${why} So ${x} ${rel} ${y}.`,
          hint: 'Write a 0 at the end of the shorter one so that both have the same number of places after the point.',
        };
      }
    },
  },
  {
    ...decimals,
    id: 'math-5-decimal-place-value.round',
    standards: [NBT4],
    dok: 1,
    difficultyTier: 'medium',
    tags: ['decimals', 'rounding'],
    generate(r): FamilyItem {
      const PLACES = [
        { places: 0, name: 'whole number', next: 'tenths' },
        { places: 1, name: 'tenth', next: 'hundredths' },
        { places: 2, name: 'hundredth', next: 'thousandths' },
      ];
      const CONTEXTS = [
        (n: string, to: string) => `A runner finished a race in ${n} seconds. Round the time to the nearest ${to}.`,
        (n: string, to: string) => `A bag of rice weighs ${n} kilograms. Round the weight to the nearest ${to}.`,
        (n: string, to: string) => `A rope is ${n} meters long. Round its length to the nearest ${to}.`,
      ];
      for (;;) {
        const thousandths = r.int(0, 99) * 1000 + r.int(1, 999);
        if (thousandths % 10 === 0) continue;
        const x = decimal(thousandths, 3);
        const round = (places: number, up: boolean) => {
          const step = 10 ** (3 - places);
          const down = Math.floor(thousandths / step);
          return decimal(up ? down + 1 : down, places, true);
        };
        const nearest = (places: number) => round(places, thousandths % 10 ** (3 - places) >= 10 ** (3 - places) / 2);
        const target = r.pick(PLACES);
        const rest = thousandths % 10 ** (3 - target.places);
        const half = 10 ** (3 - target.places) / 2;
        const up = rest >= half;
        const correct = nearest(target.places);
        const other = round(target.places, !up);
        const wrong = [other, ...PLACES.filter((p) => p !== target).map((p) => nearest(p.places))];
        if (new Set([correct, ...wrong].map((s) => Number(s.replace(/,/g, '')))).size !== 4) continue;
        const nextDigit = Math.floor(rest / (half / 5));
        const prompt = r.int(0, 2) === 0 ? r.pick(CONTEXTS)(x, target.name) : `Round ${x} to the nearest ${target.name}.`;
        const [lower, upper] = up ? [other, correct] : [correct, other];
        const verdict =
          rest === half ? `${x} is exactly halfway between ${lower} and ${upper}, and halfway rounds up to ${correct}` : `${x} rounds to ${correct}, because it is closer to ${correct} than to ${other}`;
        return {
          type: 'multiple_choice',
          prompt,
          correct,
          wrong: wrong as [string, string, string],
          explanation: `To round to the nearest ${target.name}, look at the ${target.next} digit. It is ${nextDigit}, which is ${up ? '5 or more, so round up' : 'less than 5, so round down'}. ${verdict}.`,
          hint: `Find the ${target.next} digit. Does it tell you to round up or down?`,
        };
      }
    },
  },
];
