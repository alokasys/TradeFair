/**
 * Runtime item families, end to end. A session for a family-backed skill
 * serves questions generated at request time, and the server grades each one
 * by regenerating it from its id. This test works out every answer from the
 * prompt and choices alone and expects each to be graded correct, so a wrong
 * answer key, a choice-id mismatch, or a question that changes between
 * serving and grading all fail it.
 */
import { type Page, expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerAndLoginStudent } from './helpers';

const SKILL_IDS = [
  'math-3-unknown-factor',
  'math-3-multiplication-meaning',
  'math-3-division-meaning',
  'math-3-multiply-divide-word-problems',
  'math-3-properties-multiplication',
  'math-3-two-step-word-problems',
  'math-3-arithmetic-patterns',
  'math-3-add-within-1000',
  'math-3-subtract-within-1000',
  'math-3-mass-liquid-volume',
  'math-3-fractions-number-line',
  'math-3-measure-line-plots',
  'math-3-scaled-graphs',
  'math-3-quadrilaterals',
  'math-3-partition-shapes',
  'math-4-compare-fractions',
  'math-4-tenths-hundredths',
  'math-4-place-value-times-ten',
  'math-4-multistep-word-problems',
  'math-4-line-plots-fractions',
  'math-4-angles-add',
  'math-5-powers-of-ten',
  'math-5-decimal-place-value',
  'math-K-how-many',
  'math-K-one-more',
  'math-K-number-pairs',
  'math-K-make-ten',
  'math-K-teen-numbers',
  'math-5-multiply-multidigit',
  'math-5-divide-two-digit',
  'math-5-fractions-unlike',
  'math-5-fraction-word-problems',
  'math-5-fraction-as-division',
  'math-5-multiply-scaling',
  'math-5-fraction-multiply-problems',
  'math-5-write-expressions',
  'math-5-convert-units',
  'math-5-line-plots',
  'math-5-classify-shapes',
  'math-K-measure',
  'math-K-sort-count',
  'math-K-flat-solid',
  'math-K-build-shapes',
  'math-K-compose-shapes',
  'math-5-volume-cubes',
  'math-5-coordinate-grid',
  'math-1-add-three',
  'math-1-add-properties',
  'math-1-subtract-think-add',
  'math-1-count-on',
  'math-1-find-unknown',
  'math-1-subtract-tens',
  'math-1-compose-shapes',
  'math-2-add-four',
  'math-2-explain-strategies',
  'math-2-measure-two-units',
  'math-2-line-plots',
  'math-2-number-line',
  'math-6-long-division',
  'math-6-decimal-operations',
  'math-6-gcf-lcm',
  'math-6-variable-expressions',
  'math-6-equivalent-expressions',
  'math-6-inequalities',
  'math-6-dependent-variables',
  'math-6-coordinate-plane',
  'math-6-polygons-coordinates',
  'math-6-volume-fractions',
  'math-6-statistical-questions',
  'math-6-data-displays',
  'math-6-data-summaries',
  'math-6-nets-surface-area',
  'math-7-unit-rates-fractions',
  'math-7-rational-word-problems',
  'math-7-multi-step-rational',
  'math-7-scale-drawings',
  'math-7-area-volume-surface',
  'math-7-construct-triangles',
  'math-7-cross-sections',
  'math-7-angle-relationships',
  'math-7-sampling',
  'math-7-sample-inferences',
  'math-7-distribution-overlap',
  'math-7-compare-samples',
  'math-7-relative-frequency',
  'math-7-compound-events',
  'math-8-irrational-estimates',
  'math-8-roots',
  'math-8-scientific-estimates',
  'math-8-scientific-operations',
  'math-8-transformations',
  'math-8-congruence-similarity',
  'math-8-distance-coordinates',
  'math-8-linear-functions',
  'math-8-linear-models',
  'math-8-cylinders-cones-spheres',
  'math-8-line-of-fit',
  'math-8-two-way-tables',
  'math-8-parallel-lines',
  'math-8-triangle-angles',
  'math-8-pythagorean-proof',
  'math-8-slope-triangles',
  'math-8-describe-graphs',
] as const;
type SkillId = (typeof SKILL_IDS)[number];

// Grade 8: powers of 10 read from their superscripts; every answer computed from the prompt.
const SUPERS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superscriptNumber = (s: string) => Number([...s].map((c) => (c === '⁻' ? '-' : String(SUPERS.indexOf(c)))).join(''));
const SCI = /(\d+(?:\.\d+)?) × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/;
function eightValue(text: string): number {
  const t = text.trim().replace(/^x = /, '').replace(/ cm$/, '');
  const sci = new RegExp(`^${SCI.source}$`).exec(t);
  if (sci) return Number(sci[1]) * 10 ** superscriptNumber(sci[2]!);
  const root = /^√(\d+)$/.exec(t);
  if (root) return Math.sqrt(Number(root[1]));
  const pi = /^π(?: \+ (\d+))?$/.exec(t);
  if (pi) return Math.PI + Number(pi[1] ?? 0);
  return sevenValue(t);
}
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
/** The value of "3(x + 2)", "x(x − 3)", "24/x", "2x³ − 1" or "500 − 20t" with its letter set to `at`. */
function sideAt(expression: string, at: number): number {
  const tokens = expression.replace(/−/g, '-').match(/\d+|[a-z]|[-+/()²³]/g)!;
  let i = 0;
  const factor = (): number => {
    const t = tokens[i++]!;
    let v = t === '(' ? (() => { const inner = terms(); i++; return inner; })() : /\d/.test(t) ? Number(t) : at;
    if (tokens[i] === '²' || tokens[i] === '³') v **= tokens[i++] === '²' ? 2 : 3;
    return v;
  };
  const product = () => {
    let v = factor();
    while (i < tokens.length && !['+', '-', ')'].includes(tokens[i]!)) v = tokens[i] === '/' ? (i++, v / factor()) : v * factor();
    return v;
  };
  function terms(): number {
    let v = tokens[i] === '-' ? (i++, -product()) : product();
    while (tokens[i] === '+' || tokens[i] === '-') v = tokens[i++] === '+' ? v + product() : v - product();
    return v;
  }
  return terms();
}
const isLinearSide = (expression: string) => {
  const ys = [1, 2, 3, 4, 5].map((x) => sideAt(expression, x));
  return ys.every((y, k) => k < 2 || near(y - ys[k - 1]!, ys[1]! - ys[0]!));
};
const signedPairs = (text: string) => [...text.matchAll(/\((−?\d+), (−?\d+)\)/g)].map((m) => [sevenValue(m[1]!), sevenValue(m[2]!)] as const);
/** The first number in a choice, with its sign and decimals: "2,260.8 in³" → 2260.8. */
const firstValue = (text: string) => sevenValue(/−?[\d,]+(?:\.\d+)?/.exec(text)![0]);
const SOLID_PARTS: Record<string, number> = { cone: 1, sphere: 2, cylinder: 3 };
function gradeEightDataChoices(prompt: string, texts: string[], figure = ''): string[] | null {
  const worth = (v: number) => texts.filter((t) => near(firstValue(t), v));
  let m = /^Which equation (does not define|defines) a linear function\?$/.exec(prompt);
  if (m) return texts.filter((t) => isLinearSide(t.slice(4)) === (m![1] === 'defines'));
  m = /^Which list of \(x, y\) pairs could (not )?come from a linear function\?$/.exec(prompt);
  if (m) {
    return texts.filter((t) => {
      const p = signedPairs(t);
      const straight = p.every(([x, y], k) => k < 2 || (y - p[k - 1]![1]) * (p[1]![0] - p[0]![0]) === (p[1]![1] - p[0]![1]) * (x - p[k - 1]![0]));
      return straight === !m![1];
    });
  }
  m = /graph of y = (.+) is a straight line\./.exec(prompt);
  if (m) {
    const [b, slope] = [sideAt(m[1]!, 0), sideAt(m[1]!, 1) - sideAt(m[1]!, 0)];
    return texts.filter((t) => t === `Slope ${slope < 0 ? '−' : ''}${Math.abs(slope)}, y-intercept ${b < 0 ? '−' : ''}${Math.abs(b)}`);
  }
  m = /^A linear function has y = (−?\d+) when x = (\d+), and y = (−?\d+) when x = (\d+)\./.exec(prompt);
  if (m) {
    const [y1, x1, y2, x2] = [sevenValue(m[1]!), Number(m[2]), sevenValue(m[3]!), Number(m[4])];
    return texts.filter((t) => sideAt(t.slice(4), x1) === y1 && sideAt(t.slice(4), x2) === y2);
  }
  m = /^(.+?) Which equation gives /.exec(prompt);
  if (m) {
    const [start, step] = plainNumbers(m[1]!) as [number, number];
    const change = /drains|burns|each ride costs/.test(m[1]!) ? -step : step;
    return texts.filter((t) => {
      const side = t.split(' = ')[1]!;
      return sideAt(side, 0) === start && sideAt(side, 1) - sideAt(side, 0) === change;
    });
  }
  if (/What are its rate of change and initial value\?$/.test(prompt)) {
    const [[x0, y0], [x1, y1]] = signedPairs(prompt) as [readonly [number, number], readonly [number, number]];
    const slope = (y1 - y0) / (x1 - x0);
    return texts.filter((t) => {
      const [s, b] = [...t.matchAll(/−?\d+/g)].map((n) => sevenValue(n[0]));
      return s === slope && b === y0 - slope * x0;
    });
  }
  const fitLine = /^A line of fit for data on .+ is y = (−?[\d.]+)x \+ (\d+)\. (.+)$/.exec(prompt);
  if (fitLine) {
    const [slope, b, ask] = [sevenValue(fitLine[1]!), Number(fitLine[2]), fitLine[3]!];
    const meaning = /^What does the (−?[\d.]+) tell you\?$/.exec(ask);
    if (meaning) {
      const isSlope = sevenValue(meaning[1]!) === slope;
      return texts.filter((t) => {
        const said = [...t.matchAll(/\d+(?:\.\d+)?/g)].map((n) => Number(n[0])).filter((n) => n !== 0);
        if (said.length !== 1) return false;
        return isSlope ? t.startsWith('Each ') && said[0] === Math.abs(slope) && (slope > 0 ? / more /.test(t) : / (fewer|less) /.test(t)) : !t.startsWith('Each ') && said[0] === b;
      });
    }
    const xs = plainNumbers(ask);
    return worth(/ than /.test(ask) ? Math.abs(slope) * Math.abs(xs[0]! - xs[1]!) : slope * xs[0]! + b);
  }
  m = /What does the (\d+) tell you\?$/.exec(prompt);
  if (m) {
    const [, rateOf, start] = /= (\d+)[a-z] \+ (\d+) /.exec(prompt)!;
    return texts.filter((t) => {
      const said = plainNumbers(t);
      return said.length === 1 && String(said[0]) === m![1] && (m![1] === rateOf ? t.startsWith('Each ') : m![1] === start && t.includes('at the start'));
    });
  }
  m = /^A (cylinder|cone) has a (radius|diameter) of (\d+) \w+ and a height of (\d+) \w+\./.exec(prompt);
  if (m) {
    const r = Number(m[3]) / (m[2] === 'diameter' ? 2 : 1);
    const k = (r * r * Number(m[4])) / (m[1] === 'cone' ? 3 : 1);
    return /3\.14/.test(prompt) ? worth(3.14 * k) : texts.filter((t) => t.includes('π') && near(firstValue(t), k));
  }
  m = /(?:^A sphere has|half of a sphere with) a (radius|diameter) of (\d+)/.exec(prompt);
  if (m) {
    const r = Number(m[2]) / (m[1] === 'diameter' ? 2 : 1);
    return texts.filter((t) => near(firstValue(t), ((4 / 3) * r ** 3) / (/half of a sphere/.test(prompt) ? 2 : 1)));
  }
  m = /^A (cylinder|cone) has a volume of ([\d,]+)π \S+ and a radius of (\d+)/.exec(prompt);
  if (m) return worth(((m[1] === 'cone' ? 3 : 1) * sevenValue(m[2]!)) / Number(m[3]) ** 2);
  m = /The (cylinder|cone|sphere) holds ([\d,]+) .+ How much does the (cylinder|cone|sphere) hold\?$/.exec(prompt);
  if (m) return worth((sevenValue(m[2]!) * SOLID_PARTS[m[3]!]!) / SOLID_PARTS[m[1]!]!);
  if (prompt.startsWith('A survey asked ')) {
    const rows = [...prompt.matchAll(/: (\d+) [^,]+, (\d+) don't\./g)].map((row) => [Number(row[1]), Number(row[2])] as const);
    m = /What percent of the students (.+)\?$/.exec(prompt);
    if (m) {
      const [yes, no] = rows[/^(without|not in|who skip)/.test(m[1]!) ? 1 : 0]!;
      return worth((100 * (/ don't /.test(` ${m[1]}`) ? no : yes)) / (yes + no));
    }
    if (/Is there an association between/.test(prompt)) {
      const [p1, p2] = rows.map(([yes, no]) => (100 * yes) / (yes + no)) as [number, number];
      const linked = Math.abs(p1 - p2) >= 20;
      return texts.filter((t) => t.startsWith(linked ? 'Yes' : 'No') && t.includes('%') && plainNumbers(t).join() === `${p1},${p2}`);
    }
    const [n, r1, c1, a] = plainNumbers(prompt) as [number, number, number, number];
    const [rowPart, colPart] = /How many students (.+)\?$/.exec(prompt)![1]!.split(' and ') as [string, string];
    const rowNo = /^(don't|aren't|skip)/.test(rowPart);
    const colNo = colPart.startsWith("don't");
    return worth(rowNo ? (colNo ? n - r1 - (c1 - a) : c1 - a) : colNo ? r1 - a : a);
  }
  m = /^Two parallel lines are crossed by a transversal\. What is (x|the value of x)\?$/.exec(prompt);
  if (m) {
    // Above right and below left of a crossing are one size; the other two corners are 180° minus it.
    const marks = [...figure.matchAll(/the angle (above|below) it on the (left|right) is marked ([^.]+)\./g)].map((k) => ({ wide: (k[1] === 'above') !== (k[2] === 'right'), label: k[3]! }));
    const given = marks.find((k) => k.label.endsWith('°'))!;
    const unknown = marks.find((k) => !k.label.endsWith('°'))!;
    const known = Number(given.label.slice(0, -1));
    const angle = given.wide === unknown.wide ? known : 180 - known;
    if (m[1] === 'x') return texts.filter((t) => t === `${angle}°`);
    const [, k, op, c] = /^(\d+)x ([+−]) (\d+)$/.exec(unknown.label)!;
    return worth((angle - (op === '+' ? Number(c) : -Number(c))) / Number(k));
  }
  m = /^Two angles of a triangle measure (\d+)° and (\d+)°\. What is (the third angle|the exterior angle at the third corner)\?$/.exec(prompt);
  if (m) return worth(m[3] === 'the third angle' ? 180 - Number(m[1]) - Number(m[2]) : Number(m[1]) + Number(m[2]));
  m = /the angle between the two equal sides is (\d+)°/.exec(prompt);
  if (m) return worth((180 - Number(m[1])) / 2);
  m = /has two equal angles of (\d+)° each/.exec(prompt);
  if (m) return worth(180 - 2 * Number(m[1]));
  m = /^An exterior angle of a triangle measures (\d+)°\. One of the two interior angles opposite it measures (\d+)°/.exec(prompt);
  if (m) return worth(Number(m[1]) - Number(m[2]));
  m = /^Triangle \w+ has angles of (\d+)° and (\d+)°\. Triangle \w+ has angles of (\d+)° and (\d+)°\. Are the two triangles similar\?$/.exec(prompt);
  if (m) {
    const [a, b, c, d] = m.slice(1).map(Number) as [number, number, number, number];
    const first = [a, b, 180 - a - b].sort((x, y) => x - y);
    const second = [c, d, 180 - c - d].sort((x, y) => x - y);
    const same = first.join() === second.join();
    return texts.filter((t) => t.startsWith(same ? 'Yes' : 'No') && plainNumbers(t).join() === (same ? first : [...first, ...second]).join());
  }
  m = /with legs (\d+) and (\d+)\..+ What is (.+)\?$/.exec(prompt);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    return worth(m[3] === 'the total area of the four triangles' ? 2 * a * b : a * a + b * b);
  }
  m = /^A triangle has sides of (\d+) \w+, (\d+) \w+ and (\d+) \w+\. Is it a right triangle\?$/.exec(prompt);
  if (m) {
    const [a, b, c] = m.slice(1).map(Number).sort((x, y) => x - y) as [number, number, number];
    const right = a * a + b * b === c * c;
    const want = right ? `Yes: ${a}² + ${b}² = ${a * a + b * b}, which is ${c}².` : `No: ${a}² + ${b}² = ${a * a + b * b}, but ${c}² = ${c * c}.`;
    return texts.filter((t) => t === want);
  }
  m = /^Which set of side lengths (makes|does not make) a right triangle\?$/.exec(prompt);
  if (m) {
    return texts.filter((t) => {
      const [a, b, c] = plainNumbers(t).sort((x, y) => x - y) as [number, number, number];
      return (a * a + b * b === c * c) === (m![1] === 'makes');
    });
  }
  m = /^On a line, a slope triangle has a rise of (\d+) and a run of (\d+)\. Another slope triangle on the same line has a run of (\d+)\./.exec(prompt);
  if (m) return worth((Number(m[1]) / Number(m[2])) * Number(m[3]));
  m = /^A line goes through the origin and the point \((\d+), (\d+)\)\./.exec(prompt);
  if (m) return texts.filter((t) => near(sideAt(t.slice(4), 0), 0) && near(sideAt(t.slice(4), Number(m![1])), Number(m![2])));
  m = /^A line crosses the y-axis at \(0, (−?\d+)\)\. A slope triangle on the line has a rise of (\d+) and a run of (\d+)\./.exec(prompt);
  if (m) {
    const [b, slope] = [sevenValue(m[1]!), Number(m[2]) / Number(m[3])];
    return texts.filter((t) => near(sideAt(t.slice(4), 0), b) && near(sideAt(t.slice(4), 1) - sideAt(t.slice(4), 0), slope));
  }
  if (/^During which part of the graph |^Which description matches the graph\?$|^For how many \w+ does /.test(prompt)) {
    const pts = [...figure.matchAll(/Point ([A-Z]) lines up with (\d+) on the x-axis and (\d+) on the y-axis\./g)].map((p) => ({ name: p[1]!, x: Number(p[2]), y: Number(p[3]) }));
    const parts = pts.slice(1).map((p, k) => ({ label: `From ${pts[k]!.name} to ${p.name}`, rise: p.y - pts[k]!.y, run: p.x - pts[k]!.x }));
    if (prompt.startsWith('Which description')) {
      const words = parts.map((p) => (p.rise > 0 ? 'increases' : p.rise < 0 ? 'decreases' : 'stays the same')).join(', then ');
      return texts.filter((t) => t.endsWith(` ${words}.`));
    }
    if (prompt.startsWith('For how many')) return worth(parts.find((p) => p.rise === 0)!.run);
    const steepest = Math.max(...parts.map((p) => p.rise / p.run));
    const fits = parts.filter((p) => (/stay the same|hover at one height/.test(prompt) ? p.rise === 0 : /coming back|losing|coming down|falling/.test(prompt) ? p.rise < 0 : p.rise / p.run === steepest));
    return texts.filter((t) => fits.some((p) => p.label === t));
  }
  return null;
}
function gradeEightChoices(prompt: string, texts: string[], figure = ''): string[] {
  const data = gradeEightDataChoices(prompt, texts, figure);
  if (data) return data;
  const scis = [...prompt.matchAll(new RegExp(SCI.source, 'g'))].map((m) => Number(m[1]) * 10 ** superscriptNumber(m[2]!));
  const worth = (v: number) => texts.filter((t) => near(eightValue(t), v) && !(new RegExp(SCI.source).test(t) && (Number(SCI.exec(t)![1]) < 1 || Number(SCI.exec(t)![1]) >= 10)));
  let m = /^Between which two whole numbers is √(\d+)\?$/.exec(prompt);
  if (m) {
    const n = Number(m[1]);
    return texts.filter((t) => {
      const [a, b] = numbers(t) as [number, number];
      return b === a + 1 && a * a < n && n < b * b;
    });
  }
  m = /^To the nearest tenth, what is √(\d+)\?$/.exec(prompt);
  if (m) return texts.filter((t) => Math.abs(Number(t) - Math.sqrt(Number(m![1]))) < 0.05);
  m = /^Which number is the (greatest|least): (.+)\?$/.exec(prompt);
  if (m) {
    const values = m[2]!.split(', ').map(eightValue);
    const pick = m[1] === 'greatest' ? Math.max(...values) : Math.min(...values);
    return texts.filter((t) => eightValue(t) === pick);
  }
  m = /^Solve x² = (.+)\.$/.exec(prompt);
  if (m) {
    const p = sevenValue(m[1]!);
    return texts.filter((t) => {
      const both = /^x = (.+) or x = −(.+)$/.exec(t);
      return both !== null && both[1] === both[2] && near(sevenValue(both[1]!) ** 2, p);
    });
  }
  m = /^Solve x³ = (.+)\.$/.exec(prompt) ?? /volume of (.+) cubic centimeters/.exec(prompt);
  if (m) {
    const p = sevenValue(m[1]!);
    return texts.filter((t) => !/ or /.test(t) && near(eightValue(t) ** 3, p));
  }
  m = /^What is √(\d+) ([+−]) ∛(\d+)\?$/.exec(prompt);
  if (m) {
    const [s, c] = [Math.sqrt(Number(m[1])), Math.round(Math.cbrt(Number(m[3])))];
    return worth(m[2] === '+' ? s + c : s - c);
  }
  if (prompt === 'Which number is irrational?') {
    return texts.filter((t) => {
      const sq = /^√(\d+)$/.exec(t);
      const cb = /^∛(\d+)$/.exec(t);
      return sq ? !Number.isInteger(Math.sqrt(Number(sq[1]))) : cb ? Math.round(Math.cbrt(Number(cb[1]))) ** 3 !== Number(cb[1]) : false;
    });
  }
  m = /estimate of (.+) as a single digit/.exec(prompt);
  if (m) {
    const x = sevenValue(m[1]!);
    const k = Math.floor(Math.log10(x) + 1e-12);
    return worth(Math.round(x / 10 ** k) * 10 ** k).filter((t) => /^\d × /.test(t));
  }
  if (/How many times|how many times/.test(prompt) && scis.length === 2) return worth(scis[0]! / scis[1]!);
  m = /shows (\d+(?:\.\d+)?)E(−?)(\d+)\./.exec(prompt);
  if (m) return worth(Number(m[1]) * 10 ** ((m[2] ? -1 : 1) * Number(m[3])));
  if (/How many (millimeters|meters)/.test(prompt)) return worth(scis[0]! * 1000);
  if (/\) × \(/.test(prompt)) return worth(scis[0]! * scis[1]!);
  if (/\) ÷ \(/.test(prompt)) return worth(scis[0]! / scis[1]!);
  return worth(scis[0]! + scis[1]!);
}

// Grade 7: a signed amount, perhaps money, as a decimal, fraction or mixed number: "−$7.50", "2 2/3", "$2,040.00".
function sevenValue(text: string): number {
  const t = text.trim().replace(/,/g, '');
  const sign = t.startsWith('−') ? -1 : 1;
  const body = t.replace(/^−/, '').replace(/^\$/, '');
  const mixed = /^(\d+)(?: (\d+)\/(\d+))?$/.exec(body);
  if (mixed) return sign * (Number(mixed[1]) + (mixed[2] ? Number(mixed[2]) / Number(mixed[3]) : 0));
  const fraction = /^(\d+)\/(\d+)$/.exec(body);
  if (fraction) return (sign * Number(fraction[1])) / Number(fraction[2]);
  return /^\d+\.\d+$/.test(body) ? sign * Number(body) : NaN;
}
const AMOUNT = String.raw`(−?\$?[\d,]+(?:\.\d+)?(?: \d+\/\d+)?|\d+\/\d+)`;
function amounts(prompt: string, template: string): number[] {
  const m = new RegExp(template.replaceAll('A', AMOUNT)).exec(prompt);
  expect(m, `${template} in ${prompt}`).not.toBeNull();
  return m!.slice(1).map(sevenValue);
}

// Grade 7 angles, read from the figure's text alternative: the unknown angle
// from how it sits with the known ones, then x from the unknown's label.
function sevenAngleX(figure: string): number {
  const adjacent = /^A (straight|right) angle split into \d+ angles\. In order, they measure (.+)\.$/.exec(figure);
  const crossing = /^Two straight lines cross, making four angles\. Going around, they are (.+)\.$/.exec(figure);
  const items = (adjacent ? adjacent[2]! : crossing![1]!).split(/, | and /);
  const knownAt = items.findIndex((t) => /^\d+°$/.test(t));
  const unknownAt = items.findIndex((t) => t.startsWith('an angle marked '));
  const known = items.filter((t) => /^\d+°$/.test(t)).map((t) => Number(t.slice(0, -1)));
  const angle = adjacent
    ? (adjacent[1] === 'straight' ? 180 : 90) - known.reduce((s, d) => s + d, 0)
    : Math.abs(unknownAt - knownAt) === 2
      ? known[0]!
      : 180 - known[0]!;
  const label = /^(\d*)x(?: ([+−]) (\d+))?$/.exec(items[unknownAt]!.replace('an angle marked ', ''))!;
  const c = label[2] ? (label[2] === '+' ? 1 : -1) * Number(label[3]) : 0;
  return (angle - c) / (label[1] ? Number(label[1]) : 1);
}
// x in "4x − 5 + 55 = 180", from each side's x terms and numbers.
function sevenSolve(equation: string): number {
  const terms = (side: string) => {
    let [x, n, sign] = [0, 0, 1];
    for (const t of side.trim().split(' ')) {
      if (t === '+' || t === '−') sign = t === '+' ? 1 : -1;
      else if (t.endsWith('x')) x += sign * (t === 'x' ? 1 : Number(t.slice(0, -1)));
      else n += sign * Number(t);
    }
    return [x, n];
  };
  const [[x1, n1], [x2, n2]] = equation.split(' = ').map(terms) as [number[], number[]];
  return (n2! - n1!) / (x1! - x2!);
}
const centimeters = (text: string) => [...text.matchAll(/(\d+) cm/g)].map((m) => Number(m[1]));
const makesTriangle = (lengths: number[]) => {
  const [a, b, c] = [...lengths].sort((p, q) => p - q) as [number, number, number];
  return a + b > c;
};
function sevenGeometryChoices(prompt: string, texts: string[], figure: string): string[] | null {
  if (figure) {
    const x = sevenAngleX(figure);
    return /Which equation/.test(prompt) ? texts.filter((t) => sevenSolve(t) === x) : texts.filter((t) => Number(t) === x);
  }
  if (/triangle with sides of/.test(prompt)) return texts.filter((t) => (makesTriangle(centimeters(prompt)) ? t === 'Exactly one triangle' : /shorter sides together are not longer/.test(t)));
  if (/triangle with angles of/.test(prompt)) {
    const sum = numbers(prompt).reduce((s, d) => s + d, 0);
    return texts.filter((t) => (sum === 180 ? /^More than one triangle, all the same shape/.test(t) : /do not add up to 180/.test(t)));
  }
  if (/length of the third side/.test(prompt)) {
    const [a, b] = centimeters(prompt) as [number, number];
    return texts.filter((t) => Math.abs(a - b) < centimeters(t)[0]! && centimeters(t)[0]! < a + b);
  }
  if (/Which three lengths/.test(prompt)) return texts.filter((t) => makesTriangle(centimeters(t)));
  if (/^A box is/.test(prompt)) {
    const [l, w, h] = centimeters(prompt) as [number, number, number];
    const face = /parallel to its base/.test(prompt) ? [l, w] : /parallel to its front/.test(prompt) ? [l, h] : [w, h];
    return texts.filter((t) => /^A rectangle/.test(t) && centimeters(t).sort().join() === face.sort().join());
  }
  if (/^A pyramid has/.test(prompt)) {
    const [l, w, h] = centimeters(prompt) as [number, number, number];
    if (/halfway up/.test(prompt)) return texts.filter((t) => t === `A rectangle ${l / 2} cm by ${w / 2} cm`);
    const along = Number(/parallel to the (\d+) cm sides/.exec(prompt)![1]);
    return texts.filter((t) => t === `A triangle ${along} cm wide and ${h} cm tall`);
  }
  return null;
}

// Grade 7 statistics and chance: outcomes listed from the words, data read from the lists.
const DIE = [1, 2, 3, 4, 5, 6];
function dieOutcomes(event: string): number[] {
  const pair = /^a (\d) or a (\d)$/.exec(event);
  if (pair) return DIE.filter((o) => o === Number(pair[1]) || o === Number(pair[2]));
  const one = /^a (\d)$/.exec(event);
  if (one) return DIE.filter((o) => o === Number(one[1]));
  const than = /^a number (greater|less) than (\d)$/.exec(event);
  if (than) return DIE.filter((o) => (than[1] === 'greater' ? o > Number(than[2]) : o < Number(than[2])));
  return DIE.filter((o) => o % 2 === 0);
}
const plainNumbers = (text: string) => (text.match(/\d[\d,]*/g) ?? []).map((t) => Number(t.replace(/,/g, '')));
function sevenStatsChoices(prompt: string, texts: string[]): string[] | null {
  const ns = plainNumbers(prompt);
  const worth = (v: number) => texts.filter((t) => Math.abs(sevenValue(t) - v) < 1e-9);
  if (/Which sample is most likely to represent/.test(prompt)) return texts.filter((t) => /at random/.test(t));
  if (/Why might the results not represent/.test(prompt)) return texts.filter((t) => /more likely than/.test(t));
  if (/^In a random sample of/.test(prompt)) return worth((ns[1]! * ns[2]!) / ns[0]!);
  if (/^Four random samples/.test(prompt)) {
    const [s, ...rest] = ns;
    const p = rest.pop()!;
    const lo = (Math.min(...rest) * p) / s!;
    const hi = (Math.max(...rest) * p) / s!;
    return texts.filter((t) => plainNumbers(t).join() === `${lo},${hi}` && /^Between/.test(t));
  }
  if (/how many times the mean absolute deviation/.test(prompt)) return worth(Math.abs(ns[0]! - ns[1]!) / ns[2]!);
  if (/overlap the least/.test(prompt)) {
    const pairs = [...prompt.matchAll(/Pair (\d): means (\d+) and (\d+), each with a mean absolute deviation of (\d+)/g)].map((m) => ({ name: `Pair ${m[1]}`, apart: (Number(m[3]) - Number(m[2])) / Number(m[4]) }));
    const best = pairs.reduce((b, p) => (p.apart > b.apart ? p : b));
    return texts.filter((t) => t === best.name);
  }
  if (/best supported by the data|vary more, as measured by the range/.test(prompt)) {
    const [first, second] = /: ([\d, ]+)\. .*?: ([\d, ]+)\./.exec(prompt)!.slice(1).map((s) => s.split(', ').map(Number)) as [number[], number[]];
    const own = (label: string) => (/^(seventh-grade book|fertilizer|Room A)$/.test(label) ? [first, second] : [second, first]);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const span = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
    if (/range/.test(prompt)) {
      return texts.filter((t) => {
        const m = /^The (.+) sample, with a range of (\d+)$/.exec(t)!;
        const [mine, other] = own(m[1]!);
        return span(mine!) > span(other!) && span(mine!) === Number(m[2]);
      });
    }
    return texts.filter((t) => {
      const m = /^The mean for the (.+) sample is (\d+) more than for the (.+) sample\.$/.exec(t);
      if (!m) return false;
      const [mine, other] = own(m[1]!);
      return mean(mine!) - mean(other!) === Number(m[2]);
    });
  }
  const predict = /^(.*) ([\d,]+) times\. About how many times would you expect (.+)\?$/.exec(prompt);
  if (predict) {
    const spinner = /with (\d+) equal sections, (\d+) of them red/.exec(predict[1]!);
    const p = spinner ? Number(spinner[2]) / Number(spinner[1]) : /coin/.test(predict[1]!) ? 0.5 : dieOutcomes(predict[3]!).length / 6;
    return worth(plainNumbers(predict[2]!)[0]! * p);
  }
  if (/would you expect/.test(prompt)) return worth((ns[0]! * ns[2]!) / ns[1]!);
  const colors = /sections: (.+?)\. (?:What|How)/.exec(prompt)?.[1]!.split(/, | and /) ?? [];
  const stages = [
    { at: prompt.indexOf('flips a coin'), outcomes: ['heads', 'tails'] },
    { at: prompt.indexOf('rolls a number cube'), outcomes: DIE.map(String) },
    { at: prompt.indexOf('spins a spinner'), outcomes: colors },
  ]
    .filter((s) => s.at >= 0)
    .sort((a, b) => a.at - b.at);
  if (/How many outcomes/.test(prompt)) return worth(/two number cubes/.test(prompt) ? 36 : stages[0]!.outcomes.length * stages[1]!.outcomes.length);
  if (/probability/.test(prompt)) {
    const sum = /the sum is (\d+)\?/.exec(prompt);
    if (sum) return worth(DIE.flatMap((a) => DIE.filter((b) => a + b === Number(sum[1]))).length / 36);
    const events = /probability of (.+)\?$/.exec(prompt)![1]!.split(' and ');
    const hits = stages.map((s, i) => (s.outcomes === colors ? colors.filter((c) => events[i]!.split(' or ').includes(c)).length : s.outcomes.length === 6 ? dieOutcomes(events[i]!).length : s.outcomes.filter((o) => o === events[i]).length));
    return worth((hits[0]! * hits[1]!) / (stages[0]!.outcomes.length * stages[1]!.outcomes.length));
  }
  return null;
}

// The answer worked out from the prompt's own numbers, then the one choice worth exactly that.
function gradeSevenChoices(prompt: string, texts: string[], figure = ''): string[] {
  const geometry = sevenGeometryChoices(prompt, texts, figure);
  if (geometry) return geometry;
  const stats = sevenStatsChoices(prompt, texts);
  if (stats) return stats;
  const racers = [...prompt.matchAll(/(\w+) (?:walks|jogs|swims) (\d+\/\d+) mile in (\d+\/\d+) hour/g)].map((m) => ({ name: m[1]!, speed: sevenValue(m[2]!) / sevenValue(m[3]!) }));
  if (racers.length === 2) {
    const fast = racers[0]!.speed > racers[1]!.speed ? racers[0]! : racers[1]!;
    return texts.filter((t) => t.split(', ')[0] === fast.name && Math.abs(sevenValue(t.split(', ')[1]!) - fast.speed) < 1e-9);
  }
  if (/best estimate/.test(prompt)) {
    const [a, b] = /costs/.test(prompt) ? amounts(prompt, 'costs A\\. \\w+ buys A pounds') : amounts(prompt, 'of A × A\\?');
    return texts.filter((t) => Math.abs(sevenValue(t) - a! * b!) <= 0.15 * a! * b!);
  }
  let value: number;
  if (/acre of grass|mile in each|of a wall in|cup of sugar for/.test(prompt)) {
    const [amount, time] = [...prompt.matchAll(/(\d+)\/(\d+)/g)].map((m) => Number(m[1]) / Number(m[2]));
    value = amount! / time!;
  } else if (/pound of [a-z ]+ for/.test(prompt)) {
    const [weight, price] = amounts(prompt, 'buys A pound of [a-z ]+ for A\\.');
    value = price! / weight!;
  } else if (/balance is|diver is at|At 6 a\.m\./.test(prompt)) {
    const [start, up, down] = /balance/.test(prompt)
      ? amounts(prompt, 'balance is A\\. \\w+ deposits A, then pays a bill of A')
      : /diver/.test(prompt)
        ? amounts(prompt, 'at A meters, below sea level\\. The diver rises A meters, then swims down A meters')
        : amounts(prompt, 'was A°C\\. By noon it had risen A°C\\. By 9 p\\.m\\. it had fallen A°C');
    value = start! + up! - down!;
  } else if (/changed by/.test(prompt)) {
    const [rate, days] = amounts(prompt, 'changed by A each day for A days');
    value = rate! * days!;
  } else if (/each minute|inches each day/.test(prompt)) {
    const [rate, count] = amounts(prompt, '(?:goes down|drops) A (?:meters|inches) each (?:minute|day)\\. What is the change in [a-z ]+ after A');
    value = -rate! * count!;
  } else if (/^Over \d+|went down by/.test(prompt)) {
    const [count, total] = /went down by/.test(prompt) ? amounts(prompt, 'went down by A over A weeks').reverse() : amounts(prompt, 'Over A (?:hours|days), the [a-z ]+ (?:fell|dropped) A');
    value = -total! / count!;
  } else if (/raise/.test(prompt)) {
    const [pay, percent] = amounts(prompt, 'earns A an hour and gets a A% raise');
    value = pay! * (1 + percent! / 100);
  } else if (/in the center of/.test(prompt)) {
    const [item, space] = amounts(prompt, 'A inches (?:long|wide) .*? A inches wide');
    value = (space! - item!) / 2;
  } else if (/on a book|of the rest/.test(prompt)) {
    const [start, part, percent] = /trail/.test(prompt)
      ? amounts(prompt, 'trail is A km long\\. \\w+ hikes A of it in the morning and A% of the rest')
      : amounts(prompt, 'has A\\. \\w+ spends A of it on a book, then A% of what is left');
    value = start! * (1 - part!) * (1 - percent! / 100);
  } else if (/apart on the map|hallway/.test(prompt)) {
    const [k, d] = amounts(prompt, '1 (?:inch|centimeter) stands for A (?:miles|meters)\\. .*? A (?:inches|centimeters)');
    value = k! * d!;
  } else if (/A road is|for every \d+ meters\. A wall/.test(prompt)) {
    const [k, real] = amounts(prompt, '1 (?:inch stands for|centimeter for every) A (?:miles|meters)\\. .*? is A (?:miles|meters) long');
    value = real! / k!;
  } else if (/The scale is/.test(prompt)) {
    const [a, b, k] = amounts(prompt, 'is A (?:cm|inches) by A (?:cm|inches)\\. The scale is 1 (?:cm|inch) to A');
    value = a! * b! * k! * k!;
  } else if (/redraws/.test(prompt)) {
    const [k1, len, k2] = amounts(prompt, '1 cm for every A m, and the [a-z ]+ is A cm long on it\\. \\w+ redraws it so that 1 cm stands for A m');
    value = (len! * k1!) / k2!;
  } else if (/triangle on one/.test(prompt)) {
    const [l, w, , h] = amounts(prompt, 'rectangle A m long and A m wide, with a triangle on one A m side\\. The triangle.s height is A m');
    value = l! * w! + (w! * h!) / 2;
  } else if (/window|hole for a tree/.test(prompt)) {
    const [l, w, a, b] = /window/.test(prompt) ? amounts(prompt, 'wall is A ft wide and A ft tall\\. It has a window A ft by A ft') : amounts(prompt, 'deck is A ft by A ft\\. It has a A ft by A ft hole');
    value = l! * w! - a! * b!;
  } else if (/trapezoid/.test(prompt)) {
    const [a, c, h, len] = amounts(prompt, 'parallel sides A ft and A ft and a height of A ft\\. The trough is A ft long');
    value = ((a! + c!) * h! * len!) / 2;
  } else if (/triangular prism/.test(prompt)) {
    const [b, h, len] = amounts(prompt, 'base of A ft and a height of A ft\\. The (?:tent|ramp) is A ft');
    value = (b! * h! * len!) / 2;
  } else {
    const [l, w, h] = amounts(prompt, 'A in long, A in wide and A in tall');
    value = 2 * (l! * w! + l! * h! + w! * h!);
  }
  return texts.filter((t) => Math.abs(sevenValue(t) - value) < 1e-9);
}

const apply = (x: number, op: string, y: number) =>
  op === '×' ? x * y : op === '÷' ? (y !== 0 && x % y === 0 ? x / y : NaN) : op === '+' ? x + y : op === '−' ? x - y : NaN;

// Every whole number from 0 to 1000 that makes "8 × ? = 48", "? ÷ 3 = 5",
// "5 = ? ÷ 3", "6 + ? = 24" or "6 × 7 = ?" true.
function solutions(equation: string): number[] {
  const m = /^(\S+) ([×÷+−]) (\S+) = (\S+)$/.exec(equation) ?? /^(\S+) = (\S+) ([×÷+−]) (\S+)$/.exec(equation);
  if (!m) throw new Error(`Unexpected equation: ${equation}`);
  const [x, op, y, z] = /^[×÷+−]$/.test(m[2]!) ? [m[1]!, m[2]!, m[3]!, m[4]!] : [m[2]!, m[3]!, m[4]!, m[1]!];
  const val = (t: string, v: number) => (t === '?' ? v : Number(t));
  return Array.from({ length: 1001 }, (_, v) => v).filter((v) => apply(val(x, v), op, val(y, v)) === val(z, v));
}

function solve(equation: string): number {
  const found = solutions(equation);
  if (found.length !== 1) throw new Error(`${equation} has ${found.length} solutions`);
  return found[0]!;
}

// A word problem's answer: the product when it asks for a total "in all",
// otherwise the story's total over its other number.
function wordProblemAnswer(prompt: string): number {
  const [x, y] = numbers(prompt) as [number, number];
  return / in all\?$/.test(prompt) ? x * y : x / y;
}

const numbers = (text: string) => (text.match(/\d+/g) ?? []).map(Number);

// An expression with ( ), × ÷ before + −, and "?" standing for `unknown`.
function evaluate(expr: string, unknown = NaN): number {
  const tokens = expr.match(/\d+|[?a-z×÷+−()]/g) ?? [];
  if (tokens.join('') !== expr.replace(/\s+/g, '')) throw new Error(`Unexpected expression: ${expr}`);
  let i = 0;
  const atom = (): number => {
    const t = tokens[i++]!;
    if (t !== '(') return t === '?' || /^[a-z]$/.test(t) ? unknown : Number(t);
    const v = sum();
    i++;
    return v;
  };
  const term = (): number => {
    let v = atom();
    while (tokens[i] === '×' || tokens[i] === '÷') v = apply(v, tokens[i++]!, atom());
    return v;
  };
  const sum = (): number => {
    let v = term();
    while (tokens[i] === '+' || tokens[i] === '−') v = apply(v, tokens[i++]!, term());
    return v;
  };
  return sum();
}

// "6 × 4 = 4 × ?", "8 × 7 = (8 × 5) + (8 × ?)", "5 × 6 − 9 = s": the values of the unknown that make both sides equal.
function bothSidesSolutions(equation: string): number[] {
  const [left, right] = equation.split(' = ') as [string, string];
  return Array.from({ length: 1001 }, (_, v) => v).filter((v) => Number.isFinite(evaluate(left, v)) && evaluate(left, v) === evaluate(right, v));
}

function solveBothSides(equation: string): number {
  const found = bothSidesSolutions(equation);
  if (found.length !== 1) throw new Error(`${equation} has ${found.length} solutions`);
  return found[0]!;
}

// A two-step story's answer, read sentence by sentence.
function twoStepAnswer(prompt: string): number {
  let v = NaN;
  let perPack = NaN;
  for (const sentence of prompt.split(/(?<=[.?]) /)) {
    const m = (re: RegExp) => re.exec(sentence)?.slice(1).map(Number);
    const r =
      m(/has (\d+) \w+ of (\d+) \w+\.$/) ?? m(/has \$(\d+)\.$/) ?? m(/buys (\d+) [a-z ]+ that cost \$(\d+) each\.$/) ?? m(/gives (\d+) \w+ to a \w+\.$/) ??
      m(/finds (\d+) more/) ?? m(/has (\d+) \w+ and gets (\d+) more/) ?? m(/equally (?:into|onto) (\d+)/) ?? m(/picks (\d+) \w+, and (\d+) of them are bad/) ??
      m(/^One \w+ has (\d+) red \w+ and (\d+) blue/) ?? m(/buys (\d+) \w+\.$/) ?? m(/shares (\d+) \w+ equally among (\d+) friends/) ?? m(/gives each friend (\d+) more/);
    if (!r) continue;
    const [x, y] = r as [number, number];
    if (/ of \d+ \w+\.$/.test(sentence)) v = x * y;
    else if (/has \$/.test(sentence)) v = x;
    else if (/that cost/.test(sentence)) v -= x * y;
    else if (/gives \d+ \w+ to/.test(sentence)) v -= x;
    else if (/finds|each friend/.test(sentence)) v += x;
    else if (/and gets/.test(sentence)) v = x + y;
    else if (/equally (into|onto)/.test(sentence)) v = apply(v, '÷', x);
    else if (/are bad/.test(sentence)) v = x - y;
    else if (/^One /.test(sentence)) perPack = x + y;
    else if (/buys/.test(sentence)) v = perPack * x;
    else if (/shares/.test(sentence)) v = apply(x, '÷', y);
  }
  return v;
}

// An equation that finds the story's answer, or, for "Is N reasonable?", the
// verdict and the estimate from rounding each number to the nearest ten.
function twoStepChoices(prompt: string, texts: string[]): string[] {
  const claimed = /gets (\d+)\. Round/.exec(prompt);
  if (!claimed) return texts.filter((t) => bothSidesSolutions(t).includes(twoStepAnswer(prompt)));
  const [x, y, z] = numbers(prompt) as [number, number, number];
  const [s1, s2] = /get off/.test(prompt) ? [-1, 1] : /checked out/.test(prompt) ? [1, -1] : /sells/.test(prompt) ? [-1, -1] : [1, 1];
  const round = (n: number) => Math.floor((n + 5) / 10) * 10;
  const estimate = round(x) + s1! * round(y) + s2! * round(z);
  const right = `${Math.abs(Number(claimed[1]) - estimate) <= 10 ? 'Yes' : 'No'}. It should be about ${estimate}.`;
  return texts.filter((t) => t === right);
}

// "Which has the same product as …?", "Which is equal to …?", or two people's
// claims about what a product or quotient is the same as.
function propertyChoices(prompt: string, texts: string[]): string[] {
  const target = /(?:same product as|equal to) (.+)\?$/.exec(prompt);
  if (target) return texts.filter((t) => evaluate(t) === evaluate(target[1]!));
  const m = /^(\w+) and (\w+) want to find (.+)\. \1 says it is the same as (.+)\. \2 says it is the same as (.+)\. Who is right\?$/.exec(prompt);
  if (!m) throw new Error(`Unexpected prompt: ${prompt}`);
  const value = evaluate(m[3]!);
  const [first, second] = [evaluate(m[4]!) === value, evaluate(m[5]!) === value];
  const right =
    first && second ? 'They are both right.' : !first && !second ? 'They are both wrong.' : first ? `${m[1]} is right, and ${m[2]} is not.` : `${m[2]} is right, and ${m[1]} is not.`;
  return texts.filter((t) => t === right);
}

// Values a choice from its words alone, so the test shares nothing with the generator.
function meaningValue(text: string): number {
  if (/^\d+( \+ \d+)+$/.test(text)) return numbers(text).reduce((x, y) => x + y, 0);
  const [x, y] = numbers(text) as [number, number];
  if (/^\d+ \w+ with \d+ \w+ in all$/.test(text)) return y;
  if (/^\d+ \w+ (in|on) one \w+ and \d+ \w+ (in|on) another$/.test(text)) return x + y;
  if (/^\d+ × \d+$|^\d+ \w+ with \d+ \w+ (in|on) each \w+$|^\d+ (rows of \d+ dots|jumps of \d+ on a number line)$/.test(text)) return x * y;
  throw new Error(`Unexpected choice: ${text}`);
}

// A division choice: an expression, a story ("24 apples put into bags of 6"),
// or what a "How many …" phrase counts in the prompt's story.
function divisionValue(prompt: string, text: string): number {
  const [x, y] = numbers(text) as [number, number];
  const expression = /^\d+ ([÷−×]) \d+$/.exec(text);
  if (expression) return expression[1] === '÷' ? x / y : expression[1] === '−' ? x - y : x * y;
  if (/^\d+ \w+ put (equally )?(into|onto) /.test(text)) return x / y;
  if (/ taken out$/.test(text)) return x - y;
  if (/ (in|on) each$/.test(text)) return x * y;
  const sharing = /puts (\d+) \w+ equally (?:into|onto) (\d+) \w+\./.exec(prompt);
  const grouping = /puts (\d+) \w+ (?:into|onto) \w+, with (\d+) (?:in|on) each \w+\./.exec(prompt);
  const [total, n] = (sharing ?? grouping)!.slice(1).map(Number) as [number, number];
  const containers = sharing ? n : total / n;
  if (/ fills$/.test(text)) return containers;
  if (/ each \w+$/.test(text)) return total / containers;
  if (/ in all$/.test(text)) return total;
  if (/ are left$/.test(text)) return 0;
  throw new Error(`Unexpected choice: ${text}`);
}

// "3, 7, ?, 15, 19": the step between two shown neighbours, applied to the number before the gap.
function patternAnswer(prompt: string): number {
  const terms = /pattern: (.+)\.$/.exec(prompt)![1]!.split(', ').map((t) => (t === '?' ? NaN : Number(t)));
  const gap = terms.findIndex((t) => Number.isNaN(t));
  const k = terms.findIndex((t, i) => !Number.isNaN(t) && !Number.isNaN(terms[i + 1] ?? NaN));
  return terms[gap - 1]! + (terms[k + 1]! - terms[k]!);
}

// Statements about n × 1 to n × 10, and claims about whole numbers, checked on every case.
function patternChoices(prompt: string, texts: string[]): string[] {
  const row = /from (\d+) × 1 to/.exec(prompt);
  if (row) {
    const xs = Array.from({ length: 10 }, (_, i) => Number(row[1]) * (i + 1));
    const holds = (t: string): boolean => {
      const ends = /ends in (.+)\.$/.exec(t);
      const digits = /digits add to (.+)\.$/.exec(t);
      if (t === 'Every one is even.') return xs.every((x) => x % 2 === 0);
      if (t === 'Every one is odd.') return xs.every((x) => x % 2 === 1);
      if (t === 'They go odd, even, odd, even.') return xs.every((x, i) => x % 2 === (i + 1) % 2);
      if (t === 'They go even, odd, even, odd.') return xs.every((x, i) => x % 2 === i % 2);
      if (ends) return xs.every((x) => numbers(ends[1]!).includes(x % 10));
      if (digits) return xs.every((x) => numbers(digits[1]!).includes(Math.floor(x / 10) + (x % 10)));
      throw new Error(`Unexpected choice: ${t}`);
    };
    return texts.filter(holds);
  }
  const m = /^(\w+) says (.+)\. (\w+) says (.+)\. Who is right\?$/.exec(prompt);
  if (!m) throw new Error(`Unexpected prompt: ${prompt}`);
  const n = Array.from({ length: 20 }, (_, i) => i + 1);
  const ofParity = (p: string) => n.filter((x) => x % 2 === (p === 'odd' ? 1 : 0));
  const is = (p: string, x: number) => x % 2 === (p === 'odd' ? 1 : 0);
  const claim = (c: string): boolean => {
    const sum = /^the sum of (two odd numbers|two even numbers|an odd number and an even number) is always (\w+)$/.exec(c);
    const product = /^(an odd number times an odd number|an even number times any number) is always (\w+)$/.exec(c);
    const times = /^(\d+) times any number is always (\w+)$/.exec(c);
    const ends = /^(\d+) times any number always ends in (.+)$/.exec(c);
    if (sum) {
      const [xs, ys] = sum[1] === 'two odd numbers' ? [ofParity('odd'), ofParity('odd')] : sum[1] === 'two even numbers' ? [ofParity('even'), ofParity('even')] : [ofParity('odd'), ofParity('even')];
      return xs.every((x) => ys.every((y) => is(sum[2]!, x + y)));
    }
    if (product) {
      const [xs, ys] = product[1]!.startsWith('an odd') ? [ofParity('odd'), ofParity('odd')] : [ofParity('even'), n];
      return xs.every((x) => ys.every((y) => is(product[2]!, x * y)));
    }
    if (times) return n.every((x) => is(times[2]!, Number(times[1]) * x));
    if (ends) return n.every((x) => numbers(ends[2]!).includes((Number(ends[1]) * x) % 10));
    throw new Error(`Unexpected claim: ${c}`);
  };
  const [first, second] = [claim(m[2]!), claim(m[4]!)];
  const right =
    first && second ? 'They are both right.' : !first && !second ? 'They are both wrong.' : first ? `${m[1]} is right, and ${m[3]} is not.` : `${m[3]} is right, and ${m[1]} is not.`;
  return texts.filter((t) => t === right);
}

// "523 − 278 = ?" picks the true result. "Ava works out 523 − 278 = 355.
// Check by adding" picks the inverse on Ava's result, with Yes exactly when
// it gives the first number back.
function placeValueChoices(prompt: string, texts: string[]): string[] {
  const check = /works out (\d+) ([+−]) (\d+) = (\d+)\./.exec(prompt);
  if (!check) return texts.filter((t) => Number(t) === solve(prompt));
  const [first, second, claimed] = [Number(check[1]), Number(check[3]), Number(check[4])];
  const back = check[2] === '+' ? claimed - second : claimed + second;
  const right = `${back === first ? 'Yes' : 'No'}. ${claimed} ${check[2] === '+' ? '−' : '+'} ${second} = ${back}.`;
  return texts.filter((t) => t === right);
}

// The family tests' ranges for everyday objects, so an estimate is judged without the generator.
const RANGES = JSON.parse(readFileSync(join(__dirname, '../../api/src/families/mass-volume-ranges.json'), 'utf8')) as {
  massGrams: Record<string, [number, number]>;
  capacityLiters: Record<string, [number, number]>;
};

function massVolumeChoices(prompt: string, texts: string[]): string[] {
  const within = (r: [number, number] | undefined, x: number) => !!r && x >= r[0] && x <= r[1];
  const grams = (n: string, unit: string) => Number(n) * (unit.startsWith('kilo') ? 1000 : 1);
  const lower = (t: string) => t[0]!.toLowerCase() + t.slice(1);
  const massOf = /how much mass does (.+) have\?$/.exec(prompt);
  const waterIn = /how much water does (.+) hold\?$/.exec(prompt);
  const aboutMass = /a mass of about (\d+) (\w+)\?$/.exec(prompt);
  const aboutWater = /holds about (\d+) liters? of water\?$/.exec(prompt);
  return texts.filter((t) => {
    const amount = /^(\d+) (\w+)$/.exec(t);
    if (massOf) return !!amount && !amount[2]!.startsWith('liter') && within(RANGES.massGrams[massOf[1]!], grams(amount[1]!, amount[2]!));
    if (waterIn) return !!amount && amount[2]!.startsWith('liter') && within(RANGES.capacityLiters[waterIn[1]!], Number(amount[1]));
    if (aboutMass) return within(RANGES.massGrams[lower(t)], grams(aboutMass[1]!, aboutMass[2]!));
    if (aboutWater) return within(RANGES.capacityLiters[lower(t)], Number(aboutWater[1]));
    throw new Error(`Unexpected prompt: ${prompt}`);
  });
}

// One step, from the story's words.
function oneStepAnswer(prompt: string): number {
  const [x, y] = numbers(prompt) as [number, number];
  return / equally /.test(prompt) ? x / y : /^Each /.test(prompt) ? x * y : / left\?$/.test(prompt) ? x - y : x + y;
}

// Read from the number line's text alternative, which is what a screen reader
// says: "… split into 4 equal parts. Point A is 3 parts after 0."
function numberLineChoices(prompt: string, texts: string[], figure: string | null): string[] {
  const sameFraction = (n: number, d: number, at: number, parts: number) => n * parts === at * d;
  const fraction = (t: string) => t.split('/').map(Number) as [number, number];
  const jumps = /split into (\d+) equal parts.* jump (\d+) parts?/.exec(prompt);
  if (jumps) return texts.filter((t) => sameFraction(...fraction(t), Number(jumps[2]), Number(jumps[1])));
  if (!figure) throw new Error(`No number line for: ${prompt}`);
  const parts = Number(/split into (\d+) equal parts/.exec(figure)![1]);
  const points = new Map([...figure.matchAll(/Point (\w) is (\d+) parts? after 0\./g)].map((m) => [m[1]!, Number(m[2])]));
  if (/at point P\?$/.test(prompt)) return texts.filter((t) => sameFraction(...fraction(t), points.get('P')!, parts));
  const [n, d] = /at (\d+)\/(\d+)\?$/.exec(prompt)!.slice(1).map(Number) as [number, number];
  return texts.filter((t) => sameFraction(n, d, points.get(t.replace('Point ', ''))!, parts));
}

// "2 3/4" → 2.75, "1/2" → 0.5, "3" → 3.
function lengthOf(text: string): number {
  const [whole, frac] = text.includes('/') ? (text.includes(' ') ? text.split(' ') : ['0', text]) : [text, '0/1'];
  const [n, d] = frac!.split('/').map(Number) as [number, number];
  return Number(whole) + n / d;
}

// Read from the ruler's text alternative: "… marked in fourths of an inch. The pencil starts at 0 and ends 3 marks after the 4-inch mark."
function rulerChoices(texts: string[], figure: string | null): string[] {
  const m = /marked in (fourths|halves) of an inch\. The .+ starts at 0 and ends (\d+) marks? after the (\d+)-inch mark\./.exec(figure ?? '');
  if (!m) throw new Error(`No ruler in: ${figure}`);
  const length = Number(m[3]) + Number(m[2]) / (m[1] === 'fourths' ? 4 : 2);
  return texts.filter((t) => lengthOf(t.replace(/ inch(es)?$/, '')) === length);
}

// Read from the line plot's text alternative: "… 1 3/4 inches: 3 Xs."
function linePlotAnswer(prompt: string, figure: string): number {
  const stacks = [...figure.matchAll(/([\d/ ]+?) inch(?:es)?: (\d+) Xs?\./g)].map((m) => ({ length: lengthOf(m[1]!.trim()), count: Number(m[2]) }));
  const at = (t: string) => stacks.find((s) => s.length === lengthOf(t))?.count ?? 0;
  const more = /are (.+?) inch(?:es)? long than (.+?) inch(?:es)? long\?$/.exec(prompt);
  const one = /are (.+?) inch(?:es)? long\?$/.exec(prompt);
  const longer = /longer than (\d+) inch(?:es)?\?$/.exec(prompt);
  if (more) return at(more[1]!) - at(more[2]!);
  if (one) return at(one[1]!);
  if (longer) return stacks.filter((s) => s.length > Number(longer[1])).reduce((sum, s) => sum + s.count, 0);
  return stacks.reduce((sum, s) => sum + s.count, 0);
}

// A graph's values from its text alternative: symbols times the key, or where each bar ends.
function graphAnswer(prompt: string, figure: string): number {
  const per = /Each symbol stands for (\d+) kids\./.exec(figure);
  const value = (name: string): number => {
    if (per) return Number(new RegExp(`${name}: (\\d+) symbols?\\.`).exec(figure)![1]) * Number(per[1]);
    const at = new RegExp(`The ${name} bar ends at the (\\d+) line\\.`).exec(figure);
    if (at) return Number(at[1]);
    const between = new RegExp(`The ${name} bar ends halfway between the (\\d+) and (\\d+) lines\\.`).exec(figure)!;
    return (Number(between[1]) + Number(between[2])) / 2;
  };
  let m: RegExpExecArray | null;
  if ((m = /How many kids chose (\w+)\?$/.exec(prompt))) return value(m[1]!);
  if ((m = /How many more kids chose (\w+) than (\w+) and (\w+) together\?$/.exec(prompt))) return value(m[1]!) - value(m[2]!) - value(m[3]!);
  if ((m = /How many more kids chose (\w+) or (\w+) than chose (\w+)\?$/.exec(prompt))) return value(m[1]!) + value(m[2]!) - value(m[3]!);
  if ((m = /How many more kids chose (\w+) than (\w+)\?$/.exec(prompt))) return value(m[1]!) - value(m[2]!);
  m = /How many fewer kids chose (\w+) than (\w+)\?$/.exec(prompt)!;
  return value(m[2]!) - value(m[1]!);
}

// Shapes from their text alternative: "Shape P has 4 sides, all the same length, and 4 right angles."
function shapeFacts(said: string) {
  const sides = Number(/(\d+) sides/.exec(said)![1]);
  const equal = /all the same length/.test(said) && !/not all the same length/.test(said);
  const right = /4 right angles/.test(said);
  return { triangle: sides === 3, quadrilateral: sides === 4, rhombus: sides === 4 && equal, rectangle: sides === 4 && right, square: sides === 4 && equal && right };
}

function geometryChoices(prompt: string, texts: string[], figure: string): string[] {
  const one = /The shape has ([^.]+)\./.exec(figure);
  if (/Which names fit/.test(prompt)) {
    const f = shapeFacts(one![1]!);
    const fits: Record<string, boolean> = { Quadrilateral: f.quadrilateral, Rhombus: f.rhombus, Rectangle: f.rectangle, Square: f.square, Triangle: f.triangle };
    return texts.filter((t) => fits[t]);
  }
  if (/Which statement/.test(prompt)) {
    const f = shapeFacts(one![1]!);
    const holds: Record<string, boolean> = {
      'It is a rectangle and a rhombus.': f.rectangle && f.rhombus,
      'It is a rectangle but not a rhombus.': f.rectangle && !f.rhombus,
      'It is a rhombus but not a rectangle.': f.rhombus && !f.rectangle,
      'It is not a quadrilateral.': !f.quadrilateral,
      'It is a square.': f.square,
    };
    return texts.filter((t) => holds[t]);
  }
  if (/Which one is not a square/.test(prompt)) {
    return texts.filter((t) => {
      const f = shapeFacts(new RegExp(`${t} has ([^.]+)\\.`).exec(figure)![1]!);
      return f.quadrilateral && !f.rhombus && !f.rectangle;
    });
  }
  // Partitions: "Shape P is split into 4 parts of 3, 3, 3, and 3 squares."
  const sizes = (said: string) => numbers(/parts of ([\d, and]+) squares/.exec(said)![1]!);
  const even = (xs: number[]) => xs.every((x) => x === xs[0]);
  const split = /split into (\w+)\?$/.exec(prompt);
  if (split) {
    const n = { halves: 2, thirds: 3, fourths: 4, sixths: 6, eighths: 8 }[split[1] as 'halves']!;
    return texts.filter((t) => {
      const xs = sizes(new RegExp(`${t} is split into [^.]+\\.`).exec(figure)![0]);
      return xs.length === n && even(xs);
    });
  }
  const xs = sizes(figure);
  if (/What fraction of it is shaded/.test(prompt)) return texts.filter((t) => t === `1/${xs.length}`);
  const right = xs[0] === xs[1] ? `Yes. Both parts cover ${xs[0]} squares.` : 'No. One part covers more squares.';
  return texts.filter((t) => t === right);
}

const fractionsIn = (text: string) => [...text.matchAll(/(\d+)\/(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);

// Fractions compared by cross-multiplying.
function compareFractionChoices(prompt: string, texts: string[]): string[] {
  if (/^Compare /.test(prompt)) {
    const [[a, b], [c, d]] = fractionsIn(prompt) as [[number, number], [number, number]];
    const symbol = a * d > c * b ? '>' : a * d < c * b ? '<' : '=';
    return texts.filter((t) => t === `${a}/${b} ${symbol} ${c}/${d}`);
  }
  if (/than 1\/2\?$/.test(prompt)) {
    const greater = /greater/.test(prompt);
    return texts.filter((t) => {
      const [a, b] = fractionsIn(t)[0]!;
      return greater ? 2 * a > b : 2 * a < b;
    });
  }
  if (/the (greatest|least)\?$/.test(prompt)) {
    const sign = /greatest/.test(prompt) ? 1 : -1;
    const value = (t: string) => fractionsIn(t)[0]!;
    return texts.filter((t) => texts.every((u) => u === t || sign * (value(t)[0] * value(u)[1] - value(u)[0] * value(t)[1]) > 0));
  }
  if (/ small .* large /.test(prompt)) return texts.filter((t) => /^You can't tell: the \w+ aren't the same size\.$/.test(t));
  const eaters = [...prompt.matchAll(/(\w+) ate 1\/(\d+) of it/g)].map((x) => ({ name: x[1]!, d: Number(x[2]) }));
  const more = eaters.reduce((x, y) => (x.d < y.d ? x : y));
  return texts.filter((t) => t.startsWith(`${more.name}, because`));
}

function tenthsAnswer(prompt: string): number {
  if (/\+/.test(prompt)) return fractionsIn(prompt.replace(/ = \?\/100$/, '')).reduce((sum, [a, b]) => sum + (a * 100) / b, 0);
  const n = numbers(prompt)[0]!;
  return /\?\/100$|hundredths are in|= \? hundredths$/.test(prompt) ? n * 10 : n / 10;
}

function tenthsChoices(prompt: string, texts: string[]): string[] {
  const coins = /has (\d+) dimes and (\d+) pennies/.exec(prompt);
  const hundredths = coins ? Number(coins[1]) * 10 + Number(coins[2]) : fractionsIn(prompt).reduce((sum, [a, b]) => sum + (a * 100) / b, 0);
  return texts.filter((t) => {
    const [x, y] = fractionsIn(t)[0]!;
    return x * 100 === hundredths * y;
  });
}

const plainNumber = (t: string) => Number(t.replace(/,/g, ''));
/** Where a digit sits in a number, counting the ones place as 0. */
const placesOf = (n: number, d: number) => [...String(n)].reverse().flatMap((c, i) => (Number(c) === d ? [i] : []));

function timesTenAnswer(prompt: string): number {
  const [, x, op, y] = /^([\d,]+) ([×÷]) ([\d,]+) = \?$/.exec(prompt)!;
  return apply(plainNumber(x!), op!, plainNumber(y!));
}

function timesTenChoices(prompt: string, texts: string[]): string[] {
  let m = /^In ([\d,]+), the first (\d) is worth how many times as much as the second \d\?$/.exec(prompt);
  if (m) {
    const [low, high] = placesOf(plainNumber(m[1]!), Number(m[2]));
    return texts.filter((t) => t === `${(10 ** (high! - low!)).toLocaleString('en-US')} times`);
  }
  m = /^In which number is the (\d) worth 10 times as much as the \d in ([\d,]+)\?$/.exec(prompt)!;
  const d = Number(m[1]);
  const given = placesOf(plainNumber(m[2]!), d)[0]!;
  return texts.filter((t) => placesOf(plainNumber(t), d)[0] === given + 1);
}

// A grade-4 multistep story's answer, from its words alone.
function multistepAnswer(prompt: string): number {
  const p = prompt.replace(/(\d),(?=\d{3})/g, '$1');
  let m: RegExpExecArray | null;
  const n = (i: number) => Number(m![i]);
  if ((m = /has (\d+) boxes with (\d+) pencils in each box\. It sells (\d+) pencils\./.exec(p))) return n(1) * n(2) - n(3);
  if ((m = /packs (\d+) apples into bags of (\d+)\. It sells (\d+) of the bags\./.exec(p))) return n(1) / n(2) - n(3);
  if ((m = /cost \$(\d+) each\. A class buys (\d+) tickets and pays with \$(\d+)\./.exec(p))) return n(3) - n(1) * n(2);
  if ((m = /has (\d+) shelves with (\d+) books on each and (\d+) shelves with (\d+) books on each\./.exec(p))) return n(1) * n(2) + n(3) * n(4);
  if ((m = /book has (\d+) pages\. \w+ reads (\d+) pages a day for (\d+) days\./.exec(p))) return n(1) - n(2) * n(3);
  throw new Error(`Unexpected story: ${prompt}`);
}

function multistepChoices(prompt: string, texts: string[]): string[] {
  if (/Which equation finds/.test(prompt)) {
    const value = multistepAnswer(prompt);
    return texts.filter((t) => evaluate(t.replace(/ = [a-z]$/, '').replace(/(\d),(?=\d{3})/g, '$1')) === value);
  }
  // What the remainder means: one more group, the full groups, or what's left.
  const [n, k] = numbers(prompt) as [number, number];
  const answer = / need| must /.test(prompt) ? Math.ceil(n / k) : / can .+ (fill|make)\?$/.test(prompt) ? Math.floor(n / k) : n % k;
  return texts.filter((t) => t === String(answer));
}

// Line plots in eighths, read from their text alternative: "… 3/8 inch: 2 Xs."
const eighthStacks = (figure: string) => [...figure.matchAll(/([\d/ ]+?) inch(?:es)?: (\d+) Xs?\./g)].map((m) => ({ length: lengthOf(m[1]!.trim()), count: Number(m[2]) }));

function linePlotEighthsAnswer(prompt: string, figure: string): number {
  const stacks = eighthStacks(figure);
  const end = /that are (.+?) inch(?:es)? long are put end to end/.exec(prompt);
  if (end) {
    const each = lengthOf(end[1]!);
    return each * 8 * stacks.find((s) => s.length === each)!.count;
  }
  const than = lengthOf(/longer than (.+?) inch(?:es)?\?$/.exec(prompt)![1]!);
  return stacks.filter((s) => s.length > than).reduce((sum, s) => sum + s.count, 0);
}

function linePlotEighthsChoices(texts: string[], figure: string): string[] {
  const lengths = eighthStacks(figure).map((s) => s.length);
  const difference = Math.max(...lengths) - Math.min(...lengths);
  return texts.filter((t) => lengthOf(t.replace(/ inch(es)?$/, '')) === difference);
}

// Angles, read from their text alternative: the whole, the parts in order, and the unknown.
function unknownAngle(figure: string): number {
  const degrees = (t: string) => numbers(t);
  let m = /They measure (\d+)° and (\d+)°\. The whole angle is marked/.exec(figure);
  if (m) return Number(m[1]) + Number(m[2]);
  m = /An angle of (\d+)° split into two angles .* One measures (\d+)°, and the other is marked/.exec(figure);
  if (m) return Number(m[1]) - Number(m[2]);
  m = /An angle of (\d+)° split into three angles\. In order, they measure (.+)\.$/.exec(figure)!;
  return Number(m[1]) - degrees(m[2]!).reduce((sum, d) => sum + d, 0);
}

function angleAnswer(prompt: string, figure: string | null): number {
  const [a, b] = numbers(prompt) as [number, number];
  if (/ more in the same direction/.test(prompt)) return a + b;
  if (/ in all\. It has turned /.test(prompt)) return a - b;
  return unknownAngle(figure ?? '');
}

// Grade 5 place value. Decimals are compared as whole numbers of hundred-thousandths.
const hundredThousandths = (t: string) => Math.round(Number(t.replace(/,/g, '')) * 1e5);
const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const tenTo = (sup: string) => 10 ** Number([...sup].map((c) => SUPERSCRIPT_DIGITS.indexOf(c)).join(''));
const powerValue = (text: string) =>
  text.split(' × ').reduce((product, t) => {
    const m = /^10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(t);
    return product * (m ? tenTo(m[1]!) : Number(t.replace(/,/g, '')));
  }, 1);

function powersOfTenAnswer(prompt: string): number {
  const [, a, sup] = /(\d+) × 10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/.exec(prompt)!;
  const product = Number(a) * tenTo(sup!);
  return / = \?$/.test(prompt) ? product : String(product).length - String(product).replace(/0+$/, '').length;
}

function powersOfTenChoices(prompt: string, texts: string[]): string[] {
  let m = /^In ([\d,.]+), the (?:first|second) (\d) is worth (how many times as much as|what fraction of)/.exec(prompt);
  if (m) {
    // How many places apart the two copies of the digit are, not counting the point.
    const digits = m[1]!.replace(/,/g, '').replace('.', '');
    const apart = digits.lastIndexOf(m[2]!) - digits.indexOf(m[2]!);
    const ratio = 10 ** apart;
    return texts.filter((t) => (m![3] === 'what fraction of' ? t === `1/${ratio} of it` : t === `${ratio.toLocaleString('en-US')} times as much`));
  }
  m = /^([\d,.]+) ([×÷]) (\S+) = \?$/.exec(prompt);
  if (m) {
    const [x, by] = [hundredThousandths(m[1]!), powerValue(m[3]!)];
    return texts.filter((t) => (m![2] === '×' ? hundredThousandths(t) === x * by : hundredThousandths(t) * by === x));
  }
  const tens = /^Which is the same as ((?:10 × )+10)\?$/.exec(prompt);
  const target = tens ? 10 ** tens[1]!.split(' × ').length : powerValue(/^(?:What is|Which is the same as) (\S+?)(?: written as a whole number)?\?$/.exec(prompt)![1]!);
  return texts.filter((t) => powerValue(t) === target);
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS_WORDS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function wholeFromNumberWords(text: string): number {
  let total = 0;
  let part = 0;
  for (const w of text.split(/[\s-]+/)) {
    if (NUMBER_WORDS.includes(w)) part += NUMBER_WORDS.indexOf(w);
    else if (TENS_WORDS.includes(w)) part += 10 * TENS_WORDS.indexOf(w);
    else if (w === 'hundred') part *= 100;
    else if (w === 'thousand') [total, part] = [total + part * 1000, 0];
    else throw new Error(`Unexpected number word "${w}" in ${text}`);
  }
  return total + part;
}
/** "six and forty-two thousandths", in hundred-thousandths. */
function decimalWordsValue(text: string): number {
  const [whole, fraction] = text.split(' and ');
  if (fraction === undefined) return wholeFromNumberWords(whole!) * 1e5;
  const m = /^(.+) (tenth|hundredth|thousandth)s?$/.exec(fraction)!;
  return wholeFromNumberWords(whole!) * 1e5 + wholeFromNumberWords(m[1]!) * 10 ** (5 - ['tenth', 'hundredth', 'thousandth'].indexOf(m[2]!) - 1);
}
const expandedFormValue = (text: string) =>
  text.split(' + ').reduce((sum, term) => {
    const [, d, place] = /^(\d) × (.+)$/.exec(term)!;
    const fraction = /^\(1\/(\d+)\)$/.exec(place!);
    return sum + Number(d) * (fraction ? 1e5 / Number(fraction[1]) : Number(place!.replace(/,/g, '')) * 1e5);
  }, 0);

function decimalChoices(prompt: string, texts: string[]): string[] {
  let m = /^A number is read out loud as (.+)\. Which is the number\?$/.exec(prompt);
  if (m) return texts.filter((t) => hundredThousandths(t) === decimalWordsValue(m![1]!));
  m = /^How do you say (\S+) in words\?$/.exec(prompt);
  if (m) return texts.filter((t) => decimalWordsValue(t) === hundredThousandths(m![1]!));
  m = /^Which shows (\S+) in expanded form\?$/.exec(prompt);
  if (m) return texts.filter((t) => expandedFormValue(t) === hundredThousandths(m![1]!));
  m = /^What number is (.+)\?$/.exec(prompt);
  if (m) return texts.filter((t) => hundredThousandths(t) === expandedFormValue(m![1]!));
  m = /^Which number is the (greatest|least)\?$/.exec(prompt);
  if (m) {
    const values = texts.map(hundredThousandths);
    const want = m[1] === 'greatest' ? Math.max(...values) : Math.min(...values);
    return texts.filter((t) => hundredThousandths(t) === want);
  }
  if (/^Compare /.test(prompt)) {
    return texts.filter((t) => {
      const c = /^(\S+) ([<>=]) (\S+)$/.exec(t);
      if (!c) return false;
      const [a, b] = [hundredThousandths(c[1]!), hundredThousandths(c[3]!)];
      return c[2] === '<' ? a < b : c[2] === '>' ? a > b : a === b;
    });
  }
  // Rounding: the nearest multiple of the place, written to that place.
  const x = hundredThousandths(/(\d+\.\d+)/.exec(prompt)![1]!);
  const places = ['whole number', 'tenth', 'hundredth'].indexOf(/nearest (whole number|tenth|hundredth)\b/.exec(prompt)![1]!);
  const unit = 10 ** (5 - places);
  const rounded = Math.round(x / unit) * unit;
  return texts.filter((t) => hundredThousandths(t) === rounded && (t.split('.')[1] ?? '').length === places);
}

// Kindergarten: the pictures under the words are counted from the screen.
const pictureList = (text: string) => text.match(/\p{Extended_Pictographic}/gu) ?? [];

function kindergartenAnswer(prompt: string, pictures: string[]): number {
  const n = numbers(prompt);
  let m: RegExpExecArray | null;
  if (/^How many more dots/.test(prompt)) return pictures.filter((p) => p === '⚪').length;
  if (/ in the (nest|jar|basket)\?$/.test(prompt)) return pictures.length === 1 ? 0 : NaN;
  if ((m = /^There (?:is|are) (\d+) .+\. 1 more .+ now\?$/.exec(prompt))) return Number(m[1]) + 1;
  if (/^There are \d+ \w+\. \d+ (?:is|are) .+ The rest are/.test(prompt)) return n[0]! - n[1]!;
  if (/(counts|pile of) \d+/.test(prompt)) return n[0]!;
  if ((m = /has (\d+) .+ to have 10\?$/.exec(prompt))) return 10 - Number(m[1]);
  if ((m = /box of 10 .+ and (\d+) more/.exec(prompt))) return 10 + Number(m[1]);
  if (/^How many .+ are there\?$/.test(prompt)) return pictures.length;
  return solve(prompt);
}

// Kindergarten measurement and shapes, from rough real sizes and shape facts written here.
const K_SIZE: Record<string, Record<string, number>> = {
  heavy: { '🪶': 1, '✏': 7, '🍎': 160, '📕': 500, '🐱': 4000, '🧒': 20000, '🐴': 500000, '🐘': 5000000 },
  long: { '📎': 3, '🖍': 9, '✏': 18, '📏': 30, '🐍': 180, '🚌': 1200, '🚂': 4000 },
  tall: { '🐌': 2, '🐭': 5, '🐱': 25, '🧒': 110, '🦒': 500, '🏢': 5000 },
  holds: { '🥄': 15, '☕': 250, '🫖': 1000, '🪣': 10000, '🛁': 200000 },
};
const K_MEASURABLE: Record<string, string[]> = {
  crayon: ['long', 'heavy'], backpack: ['heavy', 'holds'], tree: ['tall', 'heavy'], snake: ['long', 'heavy'], bucket: ['holds', 'heavy', 'tall'],
  cup: ['holds', 'heavy'], giraffe: ['tall', 'heavy'], ruler: ['long'], pumpkin: ['heavy'], bathtub: ['holds', 'long'],
};
const K_MEASURE_PHRASE: Record<string, string> = { long: 'how long it is', tall: 'how tall it is', heavy: 'how heavy it is', holds: 'how much it holds' };
const K_PICTURE_OF: Record<string, string> = {
  apples: '🍎', bananas: '🍌', pears: '🍐', strawberries: '🍓', dogs: '🐶', cats: '🐱', rabbits: '🐰', frogs: '🐸', 'teddy bears': '🧸', balls: '⚽',
  kites: '🪁', 'toy trains': '🚂', triangles: '🔺', squares: '🟦', stars: '⭐', hearts: '❤', cars: '🚗', buses: '🚌', bikes: '🚲', tractors: '🚜',
};
const K_SHAPE_OF: Record<string, string> = { '⚽': 'sphere', '🏀': 'sphere', '🍊': 'sphere', '🌍': 'sphere', '📦': 'cube', '🎁': 'cube', '🥫': 'cylinder', '🥁': 'cylinder', '🧻': 'cylinder', '🍦': 'cone' };
const K_FLAT_SHAPES = ['🟥', '🟦', '🟩', '🔺', '🔷', '🔶'];
const K_SIDE_COUNT: Record<string, number> = { triangle: 3, square: 4, rectangle: 4, hexagon: 6 };

function kindergartenShapeChoices(prompt: string, pictures: string[], texts: string[]): string[] | null {
  const first = (t: string) => pictureList(t)[0]!;
  let m: RegExpExecArray | null;
  if ((m = /^Which one (?:is (heavier|lighter|longer|taller|shorter) than|holds (more|less) than) an? .+\?$/.exec(prompt))) {
    const word = m[1] ?? m[2]!;
    const ref = pictures[0]!;
    const attrs = word === 'heavier' || word === 'lighter' ? ['heavy'] : word === 'longer' ? ['long'] : word === 'taller' ? ['tall'] : m[2] ? ['holds'] : ['long', 'tall'];
    const sizes = K_SIZE[attrs.find((a) => K_SIZE[a]![ref] !== undefined && texts.every((t) => K_SIZE[a]![first(t)] !== undefined))!]!;
    const more = ['heavier', 'longer', 'taller', 'more'].includes(word);
    return texts.filter((t) => (more ? sizes[first(t)]! >= 2 * sizes[ref]! : 2 * sizes[first(t)]! <= sizes[ref]!));
  }
  if ((m = /^Look at the (\w+)\. What can you measure\?$/.exec(prompt))) {
    const can = K_MEASURABLE[m[1]!]!;
    return texts.filter((t) => can.some((a) => t === K_MEASURE_PHRASE[a]));
  }
  if ((m = /^Sort the \w+\. How many (.+) are there\?$/.exec(prompt))) {
    const n = pictures.filter((p) => p === K_PICTURE_OF[m![1]!]).length;
    return texts.filter((t) => Number(t) === n);
  }
  if ((m = /Which kind has the (most|fewest)\?$/.exec(prompt))) {
    const count = (t: string) => pictures.filter((p) => p === first(t)).length;
    const want = (m[1] === 'most' ? Math.max : Math.min)(...texts.map(count));
    return texts.filter((t) => count(t) === want);
  }
  if ((m = /^Which one is (flat|solid)\?$/.exec(prompt))) return texts.filter((t) => (m![1] === 'solid' ? K_SHAPE_OF[first(t)] !== undefined : K_FLAT_SHAPES.includes(first(t))));
  if ((m = /^Which one is shaped like an? (\w+)\?$/.exec(prompt))) return texts.filter((t) => K_SHAPE_OF[first(t)] === m![1]);
  if ((m = /builds an? (\w+) with sticks and clay balls\./.exec(prompt))) return texts.filter((t) => Number(t) === K_SIDE_COUNT[m![1]!]);
  if ((m = /makes a shape with (.+), joined at the ends\./.exec(prompt))) {
    const how = m[1]!;
    const shape = /same length/.test(how) ? 'square' : /2 long/.test(how) ? 'rectangle' : Number(/^(\d+) sticks/.exec(how)![1]) === 3 ? 'triangle' : 'hexagon';
    return texts.filter((t) => t === shape);
  }
  return null;
}

// Kindergarten composing: the big shape is read from the drawn parts. A stretch of edge two parts
// share is inside; what's left is the outline, and the corners where it turns name the shape.
type Px = [number, number];
function composedName(parts: Px[][]): string {
  const same = (a: Px, b: Px) => a[0] === b[0] && a[1] === b[1];
  const turnOf = (o: Px, a: Px, b: Px) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const d2 = (a: Px, b: Px) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const corners = parts.flat();
  const pieces: [Px, Px][] = [];
  for (const s of parts) {
    s.forEach((a, i) => {
      const b = s[(i + 1) % s.length]!;
      const on = corners.filter((c) => turnOf(a, b, c) === 0 && (c[0] - a[0]) * (c[0] - b[0]) + (c[1] - a[1]) * (c[1] - b[1]) < 0);
      const stops = [a, ...on.sort((p, q) => d2(a, p) - d2(a, q)).filter((c, k, xs) => k === 0 || !same(c, xs[k - 1]!)), b];
      for (let k = 1; k < stops.length; k++) pieces.push([stops[k - 1]!, stops[k]!]);
    });
  }
  const edge = pieces.filter(([a, b]) => pieces.filter(([c, d]) => (same(a, c) && same(b, d)) || (same(a, d) && same(b, c))).length === 1);
  const ring: Px[] = [edge[0]![0]];
  let at = edge[0]![1];
  const left = edge.slice(1);
  while (left.length) {
    ring.push(at);
    const [a, b] = left.splice(left.findIndex(([p, q]) => same(p, at) || same(q, at)), 1)[0]!;
    at = same(a, at) ? b : a;
  }
  const turns = ring.filter((p, i) => turnOf(ring[(i + ring.length - 1) % ring.length]!, p, ring[(i + 1) % ring.length]!) !== 0);
  return partName(turns);
}

/** A polygon's name from its corners: square corners, equal sides and parallel sides tell the four-sided ones apart. */
function partName(pts: Px[]): string {
  if (pts.length !== 4) return { 3: 'triangle', 6: 'hexagon' }[pts.length] ?? `${pts.length} corners`;
  const side = (i: number) => [pts[(i + 1) % 4]![0] - pts[i % 4]![0], pts[(i + 1) % 4]![1] - pts[i % 4]![1]] as const;
  const square = (i: number) => side(i)[0] * side(i + 1)[0] + side(i)[1] * side(i + 1)[1] === 0;
  const parallel = (i: number) => side(i)[0] * side(i + 2)[1] - side(i)[1] * side(i + 2)[0] === 0;
  const len = (i: number) => side(i)[0] ** 2 + side(i)[1] ** 2;
  if ([0, 1, 2, 3].every(square)) return [1, 2, 3].every((i) => len(i) === len(0)) ? 'square' : 'rectangle';
  return Number(parallel(0)) + Number(parallel(1)) === 1 ? 'trapezoid' : '4 corners';
}

// Grade 1: the words, the equations, and the drawn parts.
const G1_COUNT: Record<string, number> = { a: 1, an: 1, two: 2, three: 3, four: 4 };
const kindsSaid = (text: string) =>
  [...text.matchAll(/\b(a|an|two|three|four) (triangle|square|rectangle|trapezoid)s?\b/g)].flatMap((m) => Array.from({ length: G1_COUNT[m[1]!]! }, () => m[2]!)).sort();

// Grade 2: unit lengths are rough centimeters written here; line plots are read from their text alternative.
const GRADE_TWO = new Set(['math-2-add-four', 'math-2-explain-strategies', 'math-2-measure-two-units', 'math-2-line-plots', 'math-2-number-line']);
const UNIT_CM: Record<string, number> = { 'paper clip': 3, crayon: 9, pencil: 17, cube: 2 };
function gradeTwoChoices(prompt: string, texts: string[], figure: string): string[] {
  const n = numbers(prompt);
  const is = (x: number) => texts.filter((t) => Number(t) === x);
  const plotted = new Map([...figure.matchAll(/(\d+) inch(?:es)?: (\d+) Xs?\./g)].map((m) => [Number(m[1]), Number(m[2])] as const));
  let m: RegExpExecArray | null;
  // Number lines: each mark is worth the unit, and the description says how many marks after 0 each point is.
  const unit = Number(/with a mark for every (\d+)/.exec(figure)?.[1]);
  const pointAt = (name: string) => Number(new RegExp(`Point ${name} is (\\d+) marks? after 0`).exec(figure)![1]) * unit;
  if ((m = /^What number is at point (\w)\?$/.exec(prompt))) return is(pointAt(m[1]!));
  if ((m = /^Start at point (\w)\. Jump (forward|back) (\d+)\./.exec(prompt))) return is(pointAt(m[1]!) + (m[2] === 'forward' ? 1 : -1) * Number(m[3]));
  if ((m = /^How far is it from point (\w) to point (\w)\?$/.exec(prompt))) return is(Math.abs(pointAt(m[2]!) - pointAt(m[1]!)));
  if ((m = /are (\d+) inch(?:es)? long than (\d+) inch(?:es)? long\?$/.exec(prompt))) return is((plotted.get(Number(m[1])) ?? 0) - (plotted.get(Number(m[2])) ?? 0));
  if ((m = /are (\d+) inch(?:es)? long\?$/.exec(prompt))) return is(plotted.get(Number(m[1])) ?? 0);
  if (/measured in all\?$/.test(prompt)) return is([...plotted.values()].reduce((a, b) => a + b, 0));
  if (/Which length did the most/.test(prompt)) {
    const top = Math.max(...plotted.values());
    return texts.filter((t) => plotted.get(numbers(t)[0]!) === top);
  }
  if (/Which shows how to add/.test(prompt)) return texts.filter((t) => new RegExp(`so \\d+0 \\+ \\d+ = ${n[0]! + n[1]!}$`).test(t));
  if (/Why does this work\?$/.test(prompt)) return texts.filter((t) => /split (\d+) into (\d+) and (\d+)/.test(t) && numbers(t)[1]! + numbers(t)[2]! === n[1]);
  if (/Which addition checks the answer\?$/.test(prompt)) {
    const [c, b, d] = n as [number, number, number];
    return texts.filter((t) => {
      const [x, y, z] = numbers(t) as [number, number, number];
      return z === c && x + y === z && [x, y].sort().join() === [b, d].sort().join();
    });
  }
  if ((m = /with (paper clip|crayon|pencil|cube)s and counts \d+\. Then .+ with (paper clip|crayon|pencil|cube)s/.exec(prompt))) {
    const longer = UNIT_CM[m[2]!]! > UNIT_CM[m[1]!]!;
    return texts.filter((t) => (longer ? /^Fewer, because each .+ is longer\.$/ : /^More, because each .+ is shorter\.$/).test(t));
  }
  if (/Which unit is longer\?$/.test(prompt)) {
    const units = [...prompt.matchAll(/(\d+) (paper clip|crayon|pencil|cube)s long/g)].map((x) => ({ n: Number(x[1]), u: x[2]! }));
    const fewer = units.sort((a, b) => a.n - b.n)[0]!;
    return texts.filter((t) => t === `a ${fewer.u}`);
  }
  return is(n.reduce((a, b) => a + b, 0));
}

function gradeOneChoices(prompt: string, texts: string[], polygons: Px[][]): string[] {
  const n = numbers(prompt);
  const total = (t: string) => numbers(t).reduce((a, b) => a + b, 0);
  const is = (x: number) => texts.filter((t) => Number(t) === x);
  let m: RegExpExecArray | null;
  if (/touch side to side\. What big shape/.test(prompt)) return texts.filter((t) => t === composedName(polygons));
  if (/Which parts are they\?$/.test(prompt)) return texts.filter((t) => kindsSaid(t).join() === polygons.map(partName).sort().join());
  if ((m = /How many (\w+)s are in it\?$/.exec(prompt))) return is(polygons.filter((p) => partName(p) === m![1]).length);
  if (/Which equation shows/.test(prompt)) return texts.filter((t) => /^\d+ \+ \d+ \+ \d+ = \?$/.test(t) && numbers(t).sort().join() === n.slice(0, 3).sort().join());
  if (/^Which is the same as \d+ \+ \d+ \+ \d+\?$/.test(prompt)) return texts.filter((t) => numbers(t).includes(10) && total(t) === n[0]! + n[1]! + n[2]!);
  if ((m = /Which addition fact helps you find (\d+) − (\d+)\?$/.exec(prompt))) {
    const [whole, part] = [Number(m[1]), Number(m[2])];
    return texts.filter((t) => {
      const [x, y, z] = numbers(t) as [number, number, number];
      return z === whole && x + y === z && (x === part || y === part);
    });
  }
  if ((m = /counts on to add (\d+) \+ (\d+)\./.exec(prompt))) {
    const [start, k] = [Number(m[1]), Number(m[2])];
    return texts.filter((t) => numbers(t).join() === Array.from({ length: k }, (_, i) => start + 1 + i).join());
  }
  if ((m = /^(\d+) \+ (\d+) = (\d+)\. What is/.exec(prompt))) return is(Number(m[3]));
  if ((m = /find (\d+) − (\d+)\. What number makes/.exec(prompt))) return is(Number(m[1]) - Number(m[2]));
  if ((m = /Count on to add (\d+) \+ (\d+)\./.exec(prompt))) return is(Number(m[1]) + Number(m[2]));
  if ((m = /Count back to subtract (\d+) − (\d+)\./.exec(prompt))) return is(Number(m[1]) - Number(m[2]));
  if ((m = /(\d+) − (\d+) = \? tens$/.exec(prompt))) return is((Number(m[1]) - Number(m[2])) / 10);
  if (/ in all\?$/.test(prompt)) return is(n[0]! + n[1]! + n[2]!);
  return is(solve(prompt));
}

function composeChoices(prompt: string, texts: string[], polygons: Px[][]): string[] {
  if (/How many \w+ are in it\?$/.test(prompt)) return texts.filter((t) => Number(t) === polygons.length);
  return texts.filter((t) => t === composedName(polygons));
}

function kindergartenChoices(prompt: string, pictures: string[], texts: string[]): string[] {
  let m: RegExpExecArray | null;
  const shapes = kindergartenShapeChoices(prompt, pictures, texts);
  if (shapes) return shapes;
  if ((m = /^Which group has (\d+) /.exec(prompt))) return texts.filter((t) => pictureList(t).length === Number(m![1]));
  if ((m = /^(\d+) and (\d+) make (\d+)\./.exec(prompt))) {
    const [a, b, total] = m.slice(1).map(Number);
    return texts.filter((t) => {
      const [p, q] = numbers(t);
      return p! + q! === total && !((p === a && q === b) || (p === b && q === a));
    });
  }
  if ((m = /^Which is the same as (\d+)\?$/.exec(prompt))) {
    const teen = Number(m[1]);
    return texts.filter((t) => numbers(t).reduce((x, y) => x + y, 0) === teen);
  }
  const answer = kindergartenAnswer(prompt, pictures);
  return texts.filter((t) => Number(t) === answer);
}

// Grade 5 multi-digit multiplication and division, read from the words.
const plainDigits = (text: string) => text.replace(/(\d),(?=\d{3})/g, '$1');
function multiplyDivideAnswer(prompt: string): number {
  const p = plainDigits(prompt);
  let m = /^(\d+) ([×÷]) (\d+) = \?$/.exec(p);
  if (m) return m[2] === '×' ? Number(m[1]) * Number(m[3]) : Number(m[1]) / Number(m[3]);
  m = /That leaves (\d+)\. How many more groups of (\d+) are in/.exec(p);
  if (m) return Number(m[1]) / Number(m[2]);
  const [x, y] = numbers(p) as [number, number];
  // A division story splits a total into rows, boxes, crates or shares.
  return /in rows of|come in boxes of|into crates of|equally among|the same distance each day/.test(p) ? Math.max(x, y) / Math.min(x, y) : x * y;
}

function multiplyDivideChoices(prompt: string, texts: string[]): string[] {
  const p = plainDigits(prompt);
  const rows = /partial products for (\d+) × (\d+)\?$/.exec(p);
  if (rows) {
    const [a, b] = [Number(rows[1]), Number(rows[2])];
    return texts.filter((t) => {
      const [first, second] = numbers(plainDigits(t));
      return first === a * (b % 10) && second === a * (b - (b % 10));
    });
  }
  const [n, d] = numbers(/^What is (\d+) ÷ (\d+), with a remainder\?$/.exec(p)![0]) as [number, number];
  return texts.filter((t) => {
    const [quotient, remainder] = numbers(t) as [number, number];
    return quotient * d + remainder === n && remainder < d;
  });
}

// Grade 5 fractions with unlike denominators: values compared by cross-multiplying.
function fractionValue(text: string): [number, number] {
  const m = /^(\d+)(?: (\d+)\/(\d+)|\/(\d+))?(?: [a-z]+)?$/.exec(text);
  if (!m) return [NaN, 1];
  if (m[4]) return [Number(m[1]), Number(m[4])];
  if (m[2]) return [Number(m[1]) * Number(m[3]) + Number(m[2]), Number(m[3])];
  return [Number(m[1]), 1];
}
const equalFractions = ([a, b]: [number, number], [c, d]: [number, number]) => a * d === b * c;
const addOrSubtract = ([a, b]: [number, number], op: string, [c, d]: [number, number]): [number, number] => [op === '+' ? a * d + c * b : a * d - c * b, b * d];
const fractionsOf = (text: string) => [...text.matchAll(/(\d+)\/(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);

function unlikeFractionChoices(prompt: string, texts: string[]): string[] {
  let m = /^(.+) ([+−]) (.+) = \?$/.exec(prompt);
  if (m) {
    const want = addOrSubtract(fractionValue(m[1]!), m[2]!, fractionValue(m[3]!));
    return texts.filter((t) => equalFractions(fractionValue(t), want));
  }
  const [x, y, claim] = fractionsOf(prompt) as [[number, number], [number, number], [number, number] | undefined];
  if (/^To add /.test(prompt)) {
    return texts.filter((t) => {
      const [rx, ry] = fractionsOf(t) as [[number, number], [number, number]];
      return rx[1] === ry[1] && equalFractions(rx, x) && equalFractions(ry, y);
    });
  }
  if (claim) {
    // The claimed sum is less than the bigger fraction, so it can't be right.
    const bigger = addOrSubtract(x, '−', y)[0] > 0 ? x : y;
    return texts.filter((t) => {
      const r = /^(\d+\/\d+) is less than (\d+\/\d+), but/.exec(t);
      return !!r && equalFractions(fractionValue(r[1]!), claim) && equalFractions(fractionValue(r[2]!), bigger);
    });
  }
  const want = addOrSubtract(x, / left\?$| more .+ than /.test(prompt) ? '−' : '+', y);
  return texts.filter((t) => equalFractions(fractionValue(t), want));
}

// Grade 5 fractions as division and fraction multiplication.
const leadingValue = (text: string) => fractionValue(/^\d+(?: \d+\/\d+|\/\d+)?/.exec(text)?.[0] ?? '');
const comparedWithOne = ([n, d]: [number, number]) => (n < d ? 'less' : n === d ? 'equal' : 'greater');

function fractionMultiplyAnswer(prompt: string): number {
  let m = /^(\d+)\/(\d+) × (\d+) = \?$/.exec(prompt);
  if (m) return (Number(m[1]) * Number(m[3])) / Number(m[2]);
  m = /^(\d+) ÷ \? = (\d+)\/(\d+)$/.exec(prompt);
  if (m) return (Number(m[1]) * Number(m[3])) / Number(m[2]);
  // "A class has 28 students. 3/4 of them …": the whole times the fraction.
  const [[a, b]] = fractionsOf(prompt) as [[number, number]];
  const [total] = numbers(prompt.replace(/\d+\/\d+/g, '')) as [number];
  return (total * a) / b;
}

function fractionMultiplyChoices(prompt: string, texts: string[]): string[] {
  let m = /^Which fraction is equal to (\d+) ÷ (\d+)\?$/.exec(prompt);
  if (m) return texts.filter((t) => equalFractions(fractionValue(t), [Number(m![1]), Number(m![2])]));
  m = /^(\d+) (?:friends|people|campers) share (\d+) (?!.*sack)/.exec(prompt) ?? /^An? (\d+)-meter rope is cut into (\d+) /.exec(prompt);
  if (m) {
    const [people, amount] = /rope/.test(prompt) ? [Number(m[2]), Number(m[1])] : [Number(m[1]), Number(m[2])];
    return texts.filter((t) => equalFractions(leadingValue(t), [amount, people]));
  }
  m = /^(\d+) people share an? (\d+)-pound/.exec(prompt) ?? /^(\d+)\/(\d+) is between/.exec(prompt);
  if (m) {
    const [a, b] = /sack/.test(prompt) ? [Number(m[2]), Number(m[1])] : [Number(m[1]), Number(m[2])];
    return texts.filter((t) => {
      const [lo, hi] = numbers(t) as [number, number];
      return hi === lo + 1 && lo * b < a && a < hi * b;
    });
  }
  m = /^Without multiplying, how does (.+) × (.+) compare with (\d+)\?$/.exec(prompt);
  if (m) {
    const side = comparedWithOne(fractionValue(m[1] === m[3] ? m[2]! : m[1]!));
    return texts.filter((t) => t === `It is ${{ less: 'less than', equal: 'equal to', greater: 'greater than' }[side]} ${m![3]}.`);
  }
  m = /^Which product is (greater|less) than \d+\?$/.exec(prompt);
  if (m) return texts.filter((t) => comparedWithOne(fractionValue(t.split(' × ')[0]!)) === m![1]);
  if (/^\d+\/\d+ × (\d+)\/\1 = /.test(prompt)) return texts.filter((t) => /^It is equal, because (\d+)\/\1 = 1\.$/.test(t));
  const mixed = /(\d+ \d+\/\d+)/.exec(prompt);
  if (mixed) {
    const [n, d] = fractionValue(mixed[1]!);
    const k = Number(/for (\d+) batches|the trail (\d+) times|are (\d+) showings/.exec(prompt)!.slice(1).find(Boolean));
    return texts.filter((t) => equalFractions(leadingValue(t), [n * k, d]));
  }
  // A part of a part: multiply the two fractions.
  const [x, y] = fractionsOf(prompt) as [[number, number], [number, number]];
  return texts.filter((t) => equalFractions(leadingValue(t), [x[0] * y[0], x[1] * y[1]]));
}

// Grade 5 expressions and units.
function wordsValue(words: string): number {
  const [, verb, x, y, then, k] = /^(Add|Subtract|Multiply|Divide) (\d+) (?:and|from|by) (\d+), then (add|subtract|multiply by|divide by) (\d+)\.?$/.exec(words)!;
  const [p, q, n] = [Number(x), Number(y), Number(k)];
  const first = verb === 'Add' ? p + q : verb === 'Subtract' ? q - p : verb === 'Multiply' ? p * q : p / q;
  return then === 'add' ? first + n : then === 'subtract' ? first - n : then === 'multiply by' ? first * n : first / n;
}
// Expressions here may divide unevenly (a wrong choice), so they get their own evaluator.
function expressionValue(expr: string): number {
  const tokens = expr.match(/\d+|[×÷+−()]/g) ?? [];
  let i = 0;
  const atom = (): number => {
    const t = tokens[i++]!;
    if (t !== '(') return Number(t);
    const v = sum();
    i++;
    return v;
  };
  const term = (): number => {
    let v = atom();
    while (tokens[i] === '×' || tokens[i] === '÷') v = tokens[i++] === '×' ? v * atom() : v / atom();
    return v;
  };
  const sum = (): number => {
    let v = term();
    while (tokens[i] === '+' || tokens[i] === '−') v = tokens[i++] === '+' ? v + term() : v - term();
    return v;
  };
  return sum();
}
const UNIT_RATES: Record<string, Record<string, number>> = {
  foot: { inches: 12 }, feet: { inches: 12 }, yards: { feet: 3 }, hours: { minutes: 60 }, gallons: { quarts: 4 }, pounds: { ounces: 16 },
  meters: { centimeters: 100 }, kilograms: { grams: 1000 }, kilometers: { meters: 1000 }, liters: { milliliters: 1000 },
};
const asPlural = (unit: string) => ({ foot: 'feet', inch: 'inches' } as Record<string, string>)[unit] ?? (unit === 'feet' || unit.endsWith('s') ? unit : `${unit}s`);

function expressionUnitAnswer(prompt: string): number {
  const p = plainDigits(prompt);
  const convert = /^(\d+) ([a-z]+) = \? ([a-z]+)$/.exec(p);
  if (convert) return Number(convert[1]) * UNIT_RATES[asPlural(convert[2]!)]![convert[3]!]!;
  const [, whole, big] = /(\d+) (yards|feet|hours|gallons|pounds|kilograms)\b/.exec(p)!;
  const [, part, small] = /(\d+) (feet|inches|minutes|quarts|ounces|grams)\b/.exec(p.slice(p.indexOf('.') + 1))!;
  return Number(whole) * UNIT_RATES[big!]![small!]! - Number(part);
}

function expressionUnitChoices(prompt: string, texts: string[]): string[] {
  let m = /^Which expression means "(.+)"\?$/.exec(prompt);
  if (m) return texts.filter((t) => expressionValue(t) === wordsValue(m![1]!));
  m = /^Which words describe (.+)\?$/.exec(prompt);
  if (m) return texts.filter((t) => wordsValue(t) === expressionValue(m![1]!));
  m = /^Without calculating, how does (?:(\d) × \(.+\)|\(.+\) ÷ (\d)) compare with/.exec(prompt);
  if (m) return texts.filter((t) => t === (m![1] ? `It is ${m![1]} times as large.` : `It is 1/${m![2]} as large.`));
  const [, amount, small, big] = /^([\d,]+) ([a-z]+) = how many ([a-z]+)\?$/.exec(plainDigits(prompt))!;
  const per = UNIT_RATES[big!]![asPlural(small!)]!;
  return texts.filter((t) => t.endsWith(` ${big}`) && hundredThousandths(t.split(' ')[0]!) * per === Number(amount) * 1e5);
}

// Grade 5 line plots, read from the figure's text alternative, and quadrilateral categories.
const plotStacks = (figure: string) => [...figure.matchAll(/([\d/ ]+?) inch(?:es)?: (\d+) Xs?\./g)].map((m) => ({ length: fractionValue(m[1]!.trim()), count: Number(m[2]) }));
const QUADRILATERAL_KINDS: Record<string, string[]> = {
  square: ['rectangle', 'rhombus', 'parallelogram', 'quadrilateral'],
  rectangle: ['parallelogram', 'quadrilateral'],
  rhombus: ['parallelogram', 'quadrilateral'],
  parallelogram: ['quadrilateral'],
  quadrilateral: [],
};

function plotShapeChoices(prompt: string, texts: string[], figure: string): string[] {
  const stacks = plotStacks(figure);
  // Every stack's lengths over one denominator: the product of all of them.
  const sumOf = (xs: { length: [number, number]; count: number }[]): [number, number] =>
    xs.reduce<[number, number]>(([n, d], s) => [n * s.length[1] + s.count * s.length[0] * d, d * s.length[1]], [0, 1]);
  if (/laid end to end/.test(prompt)) return texts.filter((t) => equalFractions(leadingValue(t), sumOf(stacks)));
  if (/identical glasses/.test(prompt)) {
    const [n, d] = sumOf(stacks);
    const glasses = stacks.reduce((sum, s) => sum + s.count, 0);
    return texts.filter((t) => equalFractions(leadingValue(t), [n, d * glasses]));
  }
  const one = /that are (.+?) inch(?:es)? long\?$/.exec(prompt);
  if (one) {
    const each = fractionValue(one[1]!);
    const stack = stacks.find((s) => equalFractions(s.length, each))!;
    return texts.filter((t) => equalFractions(leadingValue(t), [each[0] * stack.count, each[1]]));
  }
  if (/^Which statement is (true|false)\?$/.test(prompt)) {
    const wantTrue = /true\?$/.test(prompt);
    return texts.filter((t) => {
      const [, a, b] = /^Every (\w+) is an? (\w+)\.$/.exec(t)!;
      return QUADRILATERAL_KINDS[a!]!.includes(b!) === wantTrue;
    });
  }
  if (/^Which list goes from/.test(prompt)) {
    return texts.filter((t) => {
      const list = t.split(', ');
      const order = /most general to the most specific/.test(prompt) ? list : [...list].reverse();
      return order.every((s, i) => i === 0 || QUADRILATERAL_KINDS[s]!.includes(order[i - 1]!));
    });
  }
  // What a category has, every smaller category has too.
  return texts.filter((t) => /^Every \w+ has /.test(t));
}

// Grade 5 volume: the cubes in every box the figure's text alternative describes.
const cubesIn = (figure: string) =>
  [...figure.matchAll(/(\d+) cubes? long, (\d+) cubes? wide and (\d+) cubes? tall/g)].reduce((sum, m) => sum + Number(m[1]) * Number(m[2]) * Number(m[3]), 0);

// Grade 5 coordinate grid: the points the figure's text alternative lists.
const gridPoints = (figure: string) =>
  [...figure.matchAll(/(?:Point ([A-Z])|A point) lines up with (−?\d+) on the x-axis and (−?\d+) on the y-axis\./g)].map((m) => ({
    name: m[1],
    x: Number(m[2]!.replace('−', '-')),
    y: Number(m[3]!.replace('−', '-')),
  }));

function coordinateGridAnswer(prompt: string, figure: string): number {
  const [given] = numbers(prompt);
  if (/After how many/.test(prompt)) return gridPoints(figure).find((p) => p.y === given)!.x;
  return gridPoints(figure).find((p) => p.x === given)!.y;
}

function coordinateGridChoices(prompt: string, texts: string[], figure: string): string[] {
  const points = gridPoints(figure);
  const named = (t: string) => points.find((p) => `Point ${p.name}` === t);
  const asked = /coordinates of point ([A-Z])\?$/.exec(prompt);
  if (asked) {
    const p = points.find((q) => q.name === asked[1])!;
    return texts.filter((t) => t === `(${p.x}, ${p.y})`);
  }
  const at = /Which point is at \((\d+), (\d+)\)\?$/.exec(prompt);
  if (at) return texts.filter((t) => named(t)?.x === Number(at[1]) && named(t)?.y === Number(at[2]));
  const axis = /Which point is on the ([xy])-axis\?$/.exec(prompt);
  if (axis) return texts.filter((t) => (axis[1] === 'y' ? named(t)?.x === 0 : named(t)?.y === 0));
  // What point P shows: every choice gives the time first and the amount second.
  const p = points.find((q) => q.name === 'P')!;
  return texts.filter((t) => numbers(t)[0] === p.x && numbers(t)[1] === p.y);
}

// Grade 6: expressions read with a small parser (numbers, single letters, + − × ÷, parentheses, a number or letter
// next to a letter or "(" to multiply, and exponents ² ³ ⁴ ⁵), then compared by value.
const GRADE_SIX = new Set([
  'math-6-long-division',
  'math-6-decimal-operations',
  'math-6-gcf-lcm',
  'math-6-variable-expressions',
  'math-6-equivalent-expressions',
  'math-6-inequalities',
  'math-6-dependent-variables',
  'math-6-coordinate-plane',
  'math-6-polygons-coordinates',
  'math-6-volume-fractions',
  'math-6-statistical-questions',
  'math-6-data-displays',
  'math-6-data-summaries',
]);
const POWERS: Record<string, number> = { '²': 2, '³': 3, '⁴': 4, '⁵': 5 };
function algebra(text: string, vars: Record<string, number>): number {
  const tokens = text.replace(/,/g, '').match(/\d+(?:\.\d+)?|[A-Za-z]|[()+−×÷²³⁴⁵]/g) ?? [];
  let i = 0;
  const atom = (): number => {
    const t = tokens[i++]!;
    let v = t === '(' ? sum() : /^[A-Za-z]$/.test(t) ? vars[t]! : Number(t);
    if (t === '(') i++;
    while (tokens[i]! in POWERS) v **= POWERS[tokens[i++]!]!;
    return v;
  };
  const product = (): number => {
    let v = atom();
    for (;;) {
      const t = tokens[i];
      if (t === '×') (i++, (v *= atom()));
      else if (t === '÷') (i++, (v /= atom()));
      else if (t !== undefined && (t === '(' || /^[A-Za-z]$/.test(t))) v *= atom();
      else return v;
    }
  };
  function sum(): number {
    let v = product();
    while (tokens[i] === '+' || tokens[i] === '−') v = tokens[i++] === '+' ? v + product() : v - product();
    return v;
  }
  return sum();
}
const letters6 = (...texts: string[]) => [...new Set(texts.flatMap((t) => t.match(/[A-Za-z]/g) ?? []))];
const sameValues6 = (a: string, b: string) =>
  [2, 3.5, 7, 11.25].every((t, n) => {
    const vars = Object.fromEntries(letters6(a, b).map((l, j) => [l, t + j * 1.75 + n]));
    return Math.abs(algebra(a, vars) - algebra(b, vars)) < 1e-9;
  });
const holds6 = (equation: string, vars: Record<string, number>) => {
  const [lhs, rhs] = equation.split(' = ') as [string, string];
  return Math.abs(algebra(lhs, vars) - algebra(rhs, vars)) < 1e-9;
};
const gcd6 = (a: number, b: number): number => (b === 0 ? a : gcd6(b, a % b));
const decimal6 = (t: string): [number, number] => {
  const [w, f = ''] = t.replace(/,/g, '').split('.') as [string, string?];
  return [Number(w + f), f.length];
};
const signed6 = (t: string) => Number(t.replace('−', '-'));
const coefficients6 = (e: string) => e.split(/ [+−] /).map((t) => Number(/^\d+/.exec(t)?.[0] ?? 1));
/** "5 5/8 cubic inches" → [45, 8]; "3/16 …" → [3, 16]; "2 …" → [2, 1]. */
const mixed6 = (t: string): [number, number] => {
  const m = /^(\d+)(?: (\d+)\/(\d+)|\/(\d+))?/.exec(t)!;
  if (m[4]) return [Number(m[1]), Number(m[4])];
  if (m[2]) return [Number(m[1]) * Number(m[3]) + Number(m[2]), Number(m[3])];
  return [Number(m[1]), 1];
};
const pairOf6 = (t: string) => {
  const m = /^\((−?\d+), (−?\d+)\)$/.exec(t);
  return m ? { x: signed6(m[1]!), y: signed6(m[2]!) } : null;
};
/** Grade 6 geometry read from the screen: the points the figure lists, or the sizes the prompt gives. */
function gradeSixGeometryAnswer(prompt: string, figure: string): number | null {
  const named = (n: string) => gridPoints(figure).find((p) => p.name === n)!;
  const side = /length of side ([A-Z])([A-Z]) of/.exec(prompt);
  const names = side ? side.slice(1) : [...new Set([...prompt.matchAll(/point ([A-Z])\b/gi)].map((m) => m[1]!))];
  if (names.length === 2 && (side || /distance between|apart are they|does it travel/.test(prompt))) {
    const [p, q] = [named(names[0]!), named(names[1]!)];
    return Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
  }
  if (/rectangle [A-Z]{4}/i.test(prompt) && /perimeter|fence|area/.test(prompt)) {
    const pts = gridPoints(figure);
    const span = (vs: number[]) => Math.max(...vs) - Math.min(...vs);
    const [w, h] = [span(pts.map((p) => p.x)), span(pts.map((p) => p.y))];
    return /perimeter|fence/.test(prompt) ? 2 * (w + h) : w * h;
  }
  return null;
}
function gradeSixGeometryChoices(prompt: string, texts: string[], figure: string): string[] | null {
  const named = (n: string) => gridPoints(figure).find((p) => p.name === n)!;
  const read = /coordinates of point ([A-Z])\?$/.exec(prompt);
  if (read) {
    const p = named(read[1]!);
    return texts.filter((t) => pairOf6(t)?.x === p.x && pairOf6(t)?.y === p.y);
  }
  const at = /Which point is at \((−?\d+), (−?\d+)\)\?$/.exec(prompt);
  if (at) return texts.filter((t) => named(t.replace('Point ', ''))?.x === signed6(at[1]!) && named(t.replace('Point ', ''))?.y === signed6(at[2]!));
  if (/coordinates of corner S\?$/.test(prompt)) {
    const [p, q, r] = [named('P'), named('Q'), named('R')];
    return texts.filter((t) => pairOf6(t)?.x === p.x + r.x - q.x && pairOf6(t)?.y === p.y + r.y - q.y);
  }
  const cubes = /cubes that are 1\/(\d+) /.exec(prompt);
  const right: [number, number] | null = cubes
    ? [cubesIn(figure), Number(cubes[1]) ** 3]
    : / What is its volume\?$/.test(prompt)
      ? [...prompt.matchAll(/(\d+ \d+\/\d+|\d+\/\d+|\d+) (?:square )?(?:inch|inches|foot|feet|centimeters?)\b/g)].map((m) => mixed6(m[1]!)).reduce(([a, b], [c, d]) => [a * c, b * d], [1, 1])
      : null;
  if (right) return texts.filter((t) => mixed6(t)[0] * right[1] === right[0] * mixed6(t)[1]);
  return null;
}

// Grade 6 statistics: the data from the figure's text alternative, or the list in the prompt's first sentence.
// Quartiles are the medians of the two halves, leaving out the middle value when the count is odd; an outlier is
// more than 1.5 interquartile ranges beyond them. Statistical questions are recognized from this list.
const STATISTICAL_6 = new Set([
  'How many hours of sleep do the students in my class get on a school night?',
  'How tall are the players on our school basketball team?',
  'How many pets do the families on my street have?',
  'How long does it take the students in my class to get to school?',
  'How many books did each student in grade 6 read this summer?',
  'How old are the people at the town pool today?',
  'How much do the apples in this basket weigh?',
  'How many points did our team score in each game this season?',
  'How long do the students in my class spend on homework each night?',
  'What were the high temperatures in our town each day last month?',
  'How many letters are in the first names of the students in my class?',
  'How many brothers and sisters do the students in my grade have?',
  'How long are the songs on my favorite album?',
  'How many students are in each class at my school?',
  'How much do the dogs at the animal shelter weigh?',
  'How far can the students in my class jump in a standing long jump?',
  'How many glasses of water do the students in my class drink each day?',
  'How long can the students in my class hold their breath?',
  'How many seeds are in each apple in this bag?',
  'How many pages are in the books on this shelf?',
  'How many miles does each bus in our town drive in a day?',
  'How long are the movies playing at the theater this week?',
  'How tall are the sunflowers in our school garden?',
  'How many times can each student in my class jump rope without stopping?',
  'What do loaves of bread cost at the stores in our town?',
  'How many goals did each player on the soccer team score this season?',
  'What are the shoe sizes of the students in my class?',
  'How long are the fish that people caught at the lake this summer?',
  'How many raisins are in each small box in this pack of raisins?',
  'How many days did each light bulb in the test last before it burned out?',
  'How fast can the students in my class run 100 meters?',
  'How many minutes do the students in my class spend outside each day?',
  'How much rain fell in our town in each month of last year?',
  'How many hours a week do the teens in our town work at summer jobs?',
]);
const median6 = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length / 2;
  return Number.isInteger(h) ? (s[h - 1]! + s[h]!) / 2 : s[Math.floor(h)]!;
};
const quartiles6 = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const h = Math.floor(s.length / 2);
  return [median6(s.slice(0, h)), median6(s.slice(s.length - h))] as const;
};
const outliers6 = (xs: number[]) => {
  const [q1, q3] = quartiles6(xs);
  return xs.filter((x) => x < q1 - 1.5 * (q3 - q1) || x > q3 + 1.5 * (q3 - q1));
};
const dots6 = (figure: string) => [...figure.matchAll(/(\d+) [a-z]+: (\d+) dots?\./g)].flatMap((m) => Array.from({ length: Number(m[2]) }, () => Number(m[1])));
const bars6 = (figure: string) => [...figure.matchAll(/(\d+) to (\d+): (\d+)\./g)].map((m) => ({ lo: Number(m[1]), count: Number(m[3]) }));
/** Minimum, lower quartile, median, upper quartile and maximum, from where the box plot's parts are drawn. */
const box6 = (figure: string) => {
  const m = /starts at (\d+)\. The box runs from (\d+) to (\d+), with a line at (\d+)\. The right whisker ends at (\d+)\./.exec(figure)!;
  return [m[1], m[2], m[4], m[3], m[5]].map(Number);
};
const listed6 = (prompt: string) => numbers(prompt.split('. ')[0]!);

function gradeSixStatsAnswer(prompt: string, figure: string): number | null {
  if (figure.startsWith('A dot plot')) {
    const data = dots6(figure);
    const k = /at least (\d+)/.exec(prompt);
    if (k) return data.filter((x) => x >= Number(k[1])).length;
    if (/does it show\?$/.test(prompt)) return data.length;
    if (/range/.test(prompt)) return Math.max(...data) - Math.min(...data);
    if (/median/.test(prompt)) return median6(data);
    // The most common value: the tallest stack.
    const stacks = [...figure.matchAll(/(\d+) [a-z]+: (\d+) dots?\./g)].map((m) => [Number(m[1]), Number(m[2])] as const);
    return stacks.reduce((best, s) => (s[1] > best[1] ? s : best))[0];
  }
  if (figure.startsWith('A histogram')) {
    const bars = bars6(figure);
    const ns = numbers(prompt.slice(prompt.indexOf('. ') + 2));
    const bar = (lo: number) => bars.find((b) => b.lo === lo)!.count;
    if (/How many more/.test(prompt)) return bar(ns[0]!) - bar(ns[2]!);
    if (/in all\?$/.test(prompt)) return bars.reduce((a, b) => a + b.count, 0);
    if (ns.length === 1) return bars.filter((b) => b.lo >= ns[0]!).reduce((a, b) => a + b.count, 0);
    return bar(ns[0]!);
  }
  if (figure.startsWith('A box plot')) {
    const [min, q1, median, q3, max] = box6(figure) as [number, number, number, number, number];
    const asked = /What is the (.+)\?$/.exec(prompt)![1]!;
    return { median, range: max - min, 'interquartile range': q3 - q1, 'lower quartile': q1, 'upper quartile': q3 }[asked] ?? null;
  }
  const xs = listed6(prompt);
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  if (/mean absolute deviation of the data\?$/.test(prompt)) return xs.reduce((a, x) => a + Math.abs(x - mean), 0) / xs.length;
  if (/interquartile range of the data\?$/.test(prompt)) return quartiles6(xs)[1] - quartiles6(xs)[0];
  if (/What is the median [a-z ]+\?$/.test(prompt)) return median6(xs);
  if (/What is the mean [a-z ]+\?$/.test(prompt)) return mean;
  return null;
}

function gradeSixStatsChoices(prompt: string, texts: string[], figure: string): string[] | null {
  if (/^Which (question is a statistical question|are statistical questions)\?/.test(prompt)) return texts.filter((t) => STATISTICAL_6.has(t));
  const asked = /^Is this a statistical question\? "(.+)"$/.exec(prompt);
  if (asked) return texts.filter((t) => (STATISTICAL_6.has(asked[1]!) ? /^Yes\. .*vary/.test(t) : /^No\. .*single answer/.test(t)));
  const measure = /What does the (.+?), \d+ [a-z-]+, tell you\?$/.exec(prompt);
  if (measure) return texts.filter((t) => (['mean', 'median'].includes(measure[1]!) ? /^A typical /.test(t) : /^How much .* vary$/.test(t)));
  if (figure.startsWith('A dot plot') && /outlier/.test(prompt)) return texts.filter((t) => outliers6(dots6(figure)).includes(numbers(t)[0]!));
  if (figure.startsWith('A box plot')) {
    const values = box6(figure);
    const tail = prompt.slice(prompt.indexOf('About what percent'));
    const ns = numbers(tail);
    const [a, b] = /or (more|taller|older)\?$/.test(tail) ? [ns[0]!, values[4]!] : /or (less|fewer|shorter)\?$/.test(tail) ? [values[0]!, ns[0]!] : [ns[0]!, ns[1]!];
    return texts.filter((t) => t === `${25 * (values.indexOf(b) - values.indexOf(a))}%`);
  }
  if (/Which better describes a typical/.test(prompt)) {
    const o = outliers6(listed6(prompt));
    return texts.filter((t) => o.includes(Number(/^The median\. The outlier, (\d+), pulls the mean/.exec(t)?.[1])));
  }
  return null;
}

function gradeSixAnswer(prompt: string, figure: string): number {
  const geometry = gradeSixGeometryAnswer(prompt, figure);
  if (geometry !== null) return geometry;
  const stats = gradeSixStatsAnswer(prompt, figure);
  if (stats !== null) return stats;
  const ns = numbers(prompt.replace(/(\d),(\d{3})/g, '$1$2'));
  const division = /^([\d,]+) ÷ (\d+) = \?$/.exec(prompt);
  if (division) return ns[0]! / ns[1]!;
  if (/cars on each trip|buses that hold|boxes of|for each bracelet|tins of|on each shelf|share equally among|road trip covers/.test(prompt)) {
    const [n, d] = [Math.max(...ns), Math.min(...ns)];
    if (/left over\?$/.test(prompt)) return n % d;
    if (/How many (trips|buses)/.test(prompt)) return Math.ceil(n / d);
    if (/fill completely\?$|bracelets can/.test(prompt)) return Math.floor(n / d);
    return n / d;
  }
  if (/greatest common factor of \d+ and \d+\?$|greatest number of/.test(prompt)) return gcd6(ns[0]!, ns[1]!);
  if (/least common multiple of|packs of|blinks every|watered/.test(prompt)) return (ns[0]! * ns[1]!) / gcd6(ns[0]!, ns[1]!);
  const table = /x is ([\d, and]+), y is ([\d, and]+) and what/.exec(prompt);
  if (table) {
    const [xs, ys] = [numbers(table[1]!), numbers(table[2]!)];
    const times = ys.every((y, i) => y === (ys[0]! / xs[0]!) * xs[i]!);
    return times ? (ys[0]! / xs[0]!) * xs[3]! : xs[3]! + ys[0]! - xs[0]!;
  }
  const vars = Object.fromEntries([.../when (.+)\?$/.exec(prompt)![1]!.matchAll(/([A-Za-z]) = (\d+)/g)].map((m) => [m[1]!, Number(m[2])]));
  return algebra(/formula [A-Z] = (.+?) gives/.exec(prompt)?.[1] ?? /value of (.+) when /.exec(prompt)![1]!, vars);
}

function gradeSixChoices(prompt: string, texts: string[], figure: string): string[] {
  const geometry = gradeSixGeometryChoices(prompt, texts, figure);
  if (geometry) return geometry;
  const stats = gradeSixStatsChoices(prompt, texts, figure);
  if (stats) return stats;
  const arithmetic = /^([\d,.]+) ([+−×÷]) ([\d,.]+) = \?$/.exec(prompt);
  if (arithmetic) {
    const [[ma, pa], [mb, pb]] = [decimal6(arithmetic[1]!), decimal6(arithmetic[3]!)];
    return texts.filter((t) => {
      const [mc, pc] = decimal6(t);
      const p = Math.max(pa, pb, pc) + 4;
      const up = (m: number, q: number) => m * 10 ** (p - q);
      const op = arithmetic[2];
      if (op === '+') return up(ma, pa) + up(mb, pb) === up(mc, pc);
      if (op === '−') return up(ma, pa) - up(mb, pb) === up(mc, pc);
      if (op === '×') return ma * mb * 10 ** pc === mc * 10 ** (pa + pb);
      return ma * 10 ** pb * 10 ** pc === mc * mb * 10 ** pa;
    });
  }
  const sumOf = /common factor of (\d+) and (\d+) to write/.exec(prompt);
  if (sumOf) {
    const [a, b] = [Number(sumOf[1]), Number(sumOf[2])];
    return texts.filter((t) => {
      const m = /^(\d+)\((\d+) \+ (\d+)\)$/.exec(t);
      return !!m && algebra(t, {}) === a + b && Number(m[1]) === gcd6(a, b) && gcd6(Number(m[2]), Number(m[3])) === 1;
    });
  }
  const phrase = /"(.+)"/.exec(prompt);
  if (phrase) {
    const meanings: [RegExp, (k: number, v: number, m: number) => number][] = [
      [/^(\d+) more than ([a-z])$/, (k, v) => v + k],
      [/^(\d+) less than ([a-z])$/, (k, v) => v - k],
      [/^([a-z]) subtracted from (\d+)$/, (k, v) => k - v],
      [/^the product of (\d+) and ([a-z])$/, (k, v) => k * v],
      [/^([a-z]) divided by (\d+)$/, (k, v) => v / k],
      [/^(\d+) times the sum of ([a-z]) and (\d+)$/, (k, v, m) => k * (v + m)],
      [/^the sum of (\d+) times ([a-z]) and (\d+)$/, (k, v, m) => k * v + m],
    ];
    const [re, f] = meanings.find(([r]) => r.test(phrase[1]!))!;
    const parts = re.exec(phrase[1]!)!.slice(1);
    const letter = parts.find((p) => /^[a-z]$/.test(p))!;
    const [k, m] = parts.filter((p) => /^\d+$/.test(p)).map(Number) as [number, number?];
    return texts.filter((t) => [3, 7.5, 11].every((v) => Math.abs(algebra(t, { [letter]: v }) - f(k, v, m ?? 0)) < 1e-9));
  }
  const coefficient = /coefficient of ([a-z]) in (.+)\?$/.exec(prompt);
  if (coefficient) {
    const term = coefficient[2]!.split(/ [+−] /).find((t) => new RegExp(`^\\d*${coefficient[1]}$`).test(t))!;
    return texts.filter((t) => Number(t) === (term.length === 1 ? 1 : Number(term.slice(0, -1))));
  }
  const terms = /How many terms does (.+) have\?$/.exec(prompt);
  if (terms) return texts.filter((t) => Number(t) === terms[1]!.split(/ [+−] /).length);
  const describe = /describe the expression (.+)\?$/.exec(prompt);
  if (describe) {
    const outside = describe[1]!.replace(/\([^)]*\)/g, 'P');
    const last = outside.includes('÷') ? 'quotient' : outside.includes(' + ') ? 'sum' : outside.includes(' − ') ? 'difference' : 'product';
    return texts.filter((t) => t.startsWith(`a ${last} of`));
  }
  const stories: [RegExp, string, (n: number[], v: number) => number][] = [
    [/cost t dollars each\. \w+ buys (\d+) tickets and pays an? (\d+)-dollar/, 't', ([k, m], v) => k! * v + m!],
    [/charges c dollars a month, plus an? (\d+)-dollar fee to join\. .* for (\d+) months/, 'c', ([m, k], v) => k! * v + m!],
    [/has s stickers, gives (\d+) of them away, and shares the rest equally among (\d+) friends/, 's', ([m, k], v) => (v - m!) / k!],
    [/has (\d+) dollars and saves d dollars every week\. .* after (\d+) weeks/, 'd', ([m, k], v) => m! + k! * v],
    [/^(\d+) friends share the cost of a p-dollar pizza and an? (\d+)-dollar tip/, 'p', ([k, m], v) => (v + m!) / k!],
    [/aunt is (\d+) times as old\. .* age (\d+) years from now/, 'a', ([k, m], v) => k! * v + m!],
  ];
  const story = stories.find(([re]) => re.test(prompt));
  if (story) {
    const [re, letter, f] = story;
    const n = re.exec(prompt)!.slice(1).map(Number);
    return texts.filter((t) => [12, 30, 45.5].every((v) => Math.abs(algebra(t, { [letter]: v }) - f(n, v)) < 1e-9));
  }
  const distribute = /equals (.+) and has no parentheses\?$/.exec(prompt);
  if (distribute) return texts.filter((t) => !t.includes('(') && sameValues6(t, distribute[1]!));
  const factor = /common factor of (.+)\. Which/.exec(prompt);
  if (factor) {
    return texts.filter((t) => {
      const m = /^(\d+)\((.+)\)$/.exec(t);
      return !!m && sameValues6(t, factor[1]!) && Number(m[1]) === coefficients6(factor[1]!).reduce(gcd6, 0) && coefficients6(m[2]!).reduce(gcd6, 0) === 1;
    });
  }
  const like = /Combine like terms\. Which expression is equivalent to (.+)\?$/.exec(prompt);
  if (like) {
    const kinds = new Set(like[1]!.split(' + ').map((t) => t.replace(/^\d+/, '')));
    return texts.filter((t) => sameValues6(t, like[1]!) && t.split(' + ').length === kinds.size);
  }
  const equivalent = /equivalent to (.+)\? Select all/.exec(prompt);
  if (equivalent) return texts.filter((t) => sameValues6(t, equivalent[1]!));
  if (/Which inequality shows/.test(prompt)) {
    const dir = /taller than|more than|above/.test(prompt) ? '>' : '<';
    const c = signed6(/(−?\d+)/.exec(prompt)![1]!);
    const letter = /shows the [a-z]+ ([A-Za-z])\b/.exec(prompt)![1]!;
    return texts.filter((t) => {
      const [, l, sign, r] = /^(\S+) ([<>=]) (\S+)$/.exec(t)!;
      const [v, s, n] = l === letter ? [l, sign, r!] : [r, sign === '<' ? '>' : sign === '>' ? '<' : '=', l!];
      return v === letter && s === dir && signed6(n) === c;
    });
  }
  const solutions = /solutions of [a-z] ([<>]) (−?\d+)\?/.exec(prompt);
  if (solutions) return texts.filter((t) => (solutions[1] === '>' ? signed6(t) > signed6(solutions[2]!) : signed6(t) < signed6(solutions[2]!)));
  const which = /Which is the (dependent|independent) variable\?$/.exec(prompt);
  if (which) {
    const ind = (/after ([A-Za-z]) \w+\./.exec(prompt) ?? /Let ([A-Za-z]) be the number of/.exec(prompt) ?? /and ([A-Za-z]) the number of/.exec(prompt))![1]!;
    const dep = [...prompt.matchAll(/Let ([A-Za-z]) be|and ([A-Za-z]) the|after ([A-Za-z]) \w+\./g)].map((m) => m[1] ?? m[2] ?? m[3]).find((l) => l !== ind)!;
    return texts.filter((t) => /^([A-Za-z]),/.exec(t)?.[1] === (which[1] === 'dependent' ? dep : ind));
  }
  const inTerms = /shows ([A-Za-z]) in terms of ([A-Za-z])\?$/.exec(prompt);
  if (inTerms) {
    const [, dep, ind] = inTerms;
    const k = numbers(prompt)[0]!;
    const times = /each|every hour|every minute/.test(prompt);
    return texts.filter((t) => t.startsWith(`${dep} = `) && [1, 4, 9].every((v) => holds6(t, { [ind!]: v, [dep!]: times ? k * v : v + k })));
  }
  const table = /When ([a-z]) is ([\d, and]+), ([a-z]) is ([\d, and]+)\./.exec(prompt);
  if (table) {
    const pairs = numbers(table[2]!).map((v, i) => ({ [table[1]!]: v, [table[3]!]: numbers(table[4]!)[i]! }));
    return texts.filter((t) => pairs.every((p) => holds6(t, p)));
  }
  return texts.filter((t) => gridPoints(figure).every((p) => holds6(t, { x: p.x, y: p.y })));
}

// Grade 8 geometry: the corners the figure's text alternative lists, an image's named with primes (P′). A move,
// in words or as a coordinate rule, is applied to the corners and checked against the image's.
const GRADE_EIGHT_GEOMETRY = new Set(['math-8-transformations', 'math-8-congruence-similarity', 'math-8-distance-coordinates']);
type XY8 = { x: number; y: number };
const corners8 = (figure: string) =>
  [...figure.matchAll(/Point ([A-Z]′?) lines up with (−?\d+) on the x-axis and (−?\d+) on the y-axis\./g)].map((m) => ({
    name: m[1]!,
    x: Number(m[2]!.replace('−', '-')),
    y: Number(m[3]!.replace('−', '-')),
  }));
const corner8 = (figure: string, name: string) => corners8(figure).find((p) => p.name === name)!;
const pair8 = (p: XY8) => `(${p.x < 0 ? `−${-p.x}` : p.x}, ${p.y < 0 ? `−${-p.y}` : p.y})`;
function moveInWords8(text: string): (p: XY8) => XY8 {
  if (/reflect\w* across the x-axis/.test(text)) return (p) => ({ x: p.x, y: -p.y });
  if (/reflect\w* across the y-axis/.test(text)) return (p) => ({ x: -p.x, y: p.y });
  if (/rotat\w* 90° counterclockwise/.test(text)) return (p) => ({ x: -p.y, y: p.x });
  if (/rotat\w* 90° clockwise/.test(text)) return (p) => ({ x: p.y, y: -p.x });
  if (/rotat\w* 180°/.test(text)) return (p) => ({ x: -p.x, y: -p.y });
  const k = Number(/dilat\w* by a scale factor of (\d+)/.exec(text)?.[1] ?? 0);
  if (k) return (p) => ({ x: k * p.x, y: k * p.y });
  const across = /(\d+) units? (left|right)/.exec(text);
  const up = /(\d+) units? (up|down)/.exec(text);
  const dx = across ? Number(across[1]) * (across[2] === 'left' ? -1 : 1) : 0;
  const dy = up ? Number(up[1]) * (up[2] === 'down' ? -1 : 1) : 0;
  return (p) => ({ x: p.x + dx, y: p.y + dy });
}
function moveByRule8(rule: string): (p: XY8) => XY8 {
  const [, a, b] = /^\(x, y\) → \((.+), (.+)\)$/.exec(rule)!;
  const term = (t: string) => {
    const m = /^(−?)(\d*)([xy])(?: ([+−]) (\d+))?$/.exec(t)!;
    return (p: XY8) => (m[1] ? -1 : 1) * Number(m[2] || 1) * p[m[3] as 'x' | 'y'] + (m[4] ? (m[4] === '−' ? -1 : 1) * Number(m[5]) : 0);
  };
  return (p) => ({ x: term(a!)(p), y: term(b!)(p) });
}
const mapsOnto8 = (f: (p: XY8) => XY8, figure: string) =>
  corners8(figure)
    .filter((p) => !p.name.endsWith('′'))
    .every((p) => pair8(f(p)) === pair8(corner8(figure, `${p.name}′`)));
const sides8 = (ps: XY8[]) => ps.map((p, i) => Math.hypot(ps[(i + 1) % ps.length]!.x - p.x, ps[(i + 1) % ps.length]!.y - p.y)).sort((a, b) => a - b);

function gradeEightGeometryAnswer(prompt: string, figure: string): number {
  const side = /Side ([A-Z])([A-Z]) is \d+ units? long\. How long is side/.exec(prompt);
  if (side) {
    const [p, q] = [corner8(figure, `${side[1]}′`), corner8(figure, `${side[2]}′`)];
    return Math.hypot(p.x - q.x, p.y - q.y);
  }
  if (/What is the scale factor\?$/.test(prompt)) {
    const p = corners8(figure).find((c) => !c.name.endsWith('′') && c.x !== 0)!;
    return corner8(figure, `${p.name}′`).x / p.x;
  }
  const ps = corners8(figure);
  const [p, q] = [ps[0]!, ps[1]!];
  return Math.hypot(p.x - q.x, p.y - q.y) * Number(/each square is (\d+) meters/.exec(prompt)?.[1] ?? 1);
}

function gradeEightGeometryChoices(prompt: string, texts: string[], figure: string): string[] {
  const image = /^Triangle [A-Z]+ is (.+)\. What are the coordinates of ([A-Z])′/.exec(prompt);
  if (image) return texts.filter((t) => t === pair8(moveInWords8(image[1]!)(corner8(figure, image[2]!))));
  if (/Which rule maps/.test(prompt)) return texts.filter((t) => mapsOnto8(moveByRule8(t), figure));
  if (/Which sequence of moves/.test(prompt)) {
    return texts.filter((t) => {
      const moves = t.split(', then ').map(moveInWords8);
      return mapsOnto8((p) => moves.reduce((q, m) => m(q), p), figure);
    });
  }
  if (/Which must be true\?/.test(prompt)) {
    const k = Number(/scale factor of (\d+)/.exec(prompt)?.[1] ?? 1);
    return texts.filter((t) => {
      const times = /is (twice|three times) as long as/.exec(t);
      if (times) return k === (times[1] === 'twice' ? 2 : 3);
      if (/is the same length as|has the same area as|is congruent to/.test(t)) return k === 1;
      if (/has a larger area than/.test(t)) return k > 1;
      return /has the same measure as|is similar to/.test(t);
    });
  }
  if (/congruent, similar but not congruent, or neither\?$/.test(prompt)) {
    const all = corners8(figure);
    const [a, b] = [sides8(all.filter((p) => !p.name.endsWith('′'))), sides8(all.filter((p) => p.name.endsWith('′')))];
    const congruent = a.every((s, i) => Math.abs(s - b[i]!) < 1e-9);
    const similar = a.every((s, i) => Math.abs(s / b[i]! - a[0]! / b[0]!) < 1e-9);
    return texts.filter((t) => t === (congruent ? 'Congruent' : similar ? 'Similar, but not congruent' : 'Neither congruent nor similar'));
  }
  const ps = corners8(figure);
  const [p, q] = [ps[0]!, ps[1]!];
  const d = Math.hypot(p.x - q.x, p.y - q.y);
  return texts.filter((t) => {
    const [lo, hi] = numbers(t) as [number, number];
    return hi === lo + 1 && lo < d && d < hi;
  });
}

// Grade 6 nets: the faces the figure's text alternative lists, or a box's sizes from the story.
const netFaces6 = (figure: string) =>
  [...figure.matchAll(/a (\d+) by (\d+) (rectangle|square)|a right triangle with legs of (\d+) and (\d+)|a triangle with a base of (\d+) and a height of (\d+)/g)].map((m) =>
    m[1] ? { kind: m[3]!, a: Number(m[1]), b: Number(m[2]), area: Number(m[1]) * Number(m[2]) } : { kind: m[4] ? 'right triangle' : 'triangle', a: 0, b: 0, area: (Number(m[4] ?? m[6]) * Number(m[5] ?? m[7])) / 2 }
  );
function netSolid6(figure: string): string {
  const faces = netFaces6(figure);
  if (faces.some((f) => f.kind === 'right triangle')) return 'A triangular prism';
  if (faces.some((f) => f.kind === 'triangle')) return 'A square pyramid';
  return faces.every((f) => f.kind === 'square' && f.a === faces[0]!.a) ? 'A cube' : 'A rectangular prism';
}
function netsAnswer6(prompt: string, figure: string): number {
  if (figure) return netFaces6(figure).reduce((sum, f) => sum + f.area, 0);
  const [l, w, h] = numbers(prompt) as [number, number, number];
  return /no top|no lid/.test(prompt) ? l * w + 2 * l * h + 2 * w * h : 2 * (l * w + l * h + w * h);
}

/** The choice texts that would be correct, out of the ones on screen. */
function correctChoices(skillId: SkillId, prompt: string, texts: string[], figure: string | null = null, pictures: string[] = [], polygons: Px[][] = []): string[] {
  if (skillId === 'math-6-nets-surface-area') return texts.filter((t) => t === netSolid6(figure ?? ''));
  if (GRADE_EIGHT_GEOMETRY.has(skillId)) return gradeEightGeometryChoices(prompt, texts, figure ?? '');
  if (skillId.startsWith('math-8-')) return gradeEightChoices(prompt, texts, figure ?? '');
  if (skillId.startsWith('math-7-')) return gradeSevenChoices(prompt, texts, figure ?? '');
  if (skillId === 'math-K-compose-shapes') return composeChoices(prompt, texts, polygons);
  if (skillId.startsWith('math-1-')) return gradeOneChoices(prompt, texts, polygons);
  if (skillId.startsWith('math-2-') && GRADE_TWO.has(skillId)) return gradeTwoChoices(prompt, texts, figure ?? '');
  if (skillId === 'math-5-volume-cubes') return texts.filter((t) => evaluate(t) === cubesIn(figure ?? ''));
  if (skillId === 'math-5-coordinate-grid') return coordinateGridChoices(prompt, texts, figure ?? '');
  if (GRADE_SIX.has(skillId)) return gradeSixChoices(prompt, texts, figure ?? '');
  if (skillId.startsWith('math-K-')) return kindergartenChoices(prompt, pictures, texts);
  if (skillId === 'math-5-powers-of-ten') return powersOfTenChoices(prompt, texts);
  if (skillId === 'math-5-decimal-place-value') return decimalChoices(prompt, texts);
  if (skillId === 'math-5-multiply-multidigit' || skillId === 'math-5-divide-two-digit') return multiplyDivideChoices(prompt, texts);
  if (skillId === 'math-5-fractions-unlike' || skillId === 'math-5-fraction-word-problems') return unlikeFractionChoices(prompt, texts);
  if (skillId === 'math-5-fraction-as-division' || skillId === 'math-5-multiply-scaling' || skillId === 'math-5-fraction-multiply-problems') return fractionMultiplyChoices(prompt, texts);
  if (skillId === 'math-5-write-expressions' || skillId === 'math-5-convert-units') return expressionUnitChoices(prompt, texts);
  if (skillId === 'math-5-line-plots' || skillId === 'math-5-classify-shapes') return plotShapeChoices(prompt, texts, figure ?? '');
  if (skillId === 'math-4-compare-fractions') return compareFractionChoices(prompt, texts);
  if (skillId === 'math-4-tenths-hundredths') return tenthsChoices(prompt, texts);
  if (skillId === 'math-4-place-value-times-ten') return timesTenChoices(prompt, texts);
  if (skillId === 'math-4-multistep-word-problems') return multistepChoices(prompt, texts);
  if (skillId === 'math-4-line-plots-fractions') return linePlotEighthsChoices(texts, figure ?? '');
  if (skillId === 'math-4-angles-add') {
    const x = unknownAngle(figure ?? '');
    return texts.filter((t) => {
      const found = solutions(t.replace('x', '?'));
      return found.length === 1 && found[0] === x;
    });
  }
  if (skillId === 'math-3-fractions-number-line') return numberLineChoices(prompt, texts, figure);
  if (skillId === 'math-3-measure-line-plots') return rulerChoices(texts, figure);
  if (skillId === 'math-3-scaled-graphs') return texts.filter((t) => Number(t) === graphAnswer(prompt, figure ?? ''));
  if (skillId === 'math-3-quadrilaterals' || skillId === 'math-3-partition-shapes') return geometryChoices(prompt, texts, figure ?? '');
  if (skillId === 'math-3-properties-multiplication') return propertyChoices(prompt, texts);
  if (skillId === 'math-3-two-step-word-problems') return twoStepChoices(prompt, texts);
  if (skillId === 'math-3-arithmetic-patterns') return patternChoices(prompt, texts);
  if (skillId === 'math-3-add-within-1000' || skillId === 'math-3-subtract-within-1000') return placeValueChoices(prompt, texts);
  if (skillId === 'math-3-mass-liquid-volume') return massVolumeChoices(prompt, texts);
  if (skillId === 'math-3-multiply-divide-word-problems') {
    const answer = wordProblemAnswer(prompt);
    return texts.filter((t) => solutions(t).includes(answer));
  }
  if (skillId === 'math-3-multiplication-meaning') {
    // Groups times group size; a number line's 0 is only where it starts.
    const [groups, size] = numbers(prompt).filter((n) => n !== 0) as [number, number];
    return texts.filter((t) => meaningValue(t) === groups * size);
  }
  if (skillId === 'math-3-division-meaning') {
    const [total, n] = numbers(prompt) as [number, number];
    return texts.filter((t) => divisionValue(prompt, t) === total / n);
  }
  const fact = /find (\d+) ÷ (\d+)\?$/.exec(prompt);
  const reasoning = /missing number in (.+)\?$/.exec(prompt);
  let right: string[];
  if (fact) {
    const [c, a] = [Number(fact[1]), Number(fact[2])];
    right = [`${a} × ${c / a} = ${c}`];
  } else if (reasoning) {
    const [a, c] = numbers(reasoning[1]!) as [number, number];
    right = [`${c} ÷ ${a} tells me the missing number.`];
  } else {
    const [total, shown] = numbers(prompt) as [number, number];
    right = [`${total} ÷ ${shown} = n`, `n × ${shown} = ${total}`, `${shown} × n = ${total}`];
  }
  return texts.filter((t) => right.includes(t));
}

async function answerCorrectly(page: Page, skillId: SkillId): Promise<{ prompt: string; isCorrect: boolean }> {
  const prompt = (await page.locator('.s-card h2').first().innerText()).trim();
  const input = page.getByRole('textbox', { name: 'Your answer' });
  const multi = page.getByRole('group', { name: 'Select all that apply' });
  const single = page.getByRole('group', { name: 'Answer choices' });
  await expect(input.or(multi).or(single)).toBeVisible();
  const figureEl = page.locator('.s-card svg[role="img"]');
  const figure = (await figureEl.count()) ? await figureEl.first().getAttribute('aria-label') : null;
  const picturesEl = page.getByTestId('prompt-pictures');
  const pictures = (await picturesEl.count()) ? pictureList(await picturesEl.innerText()) : [];
  const polygons = await figureEl.locator('polygon').evaluateAll((els) =>
    els.map((e) => (e.getAttribute('points') ?? '').trim().split(/\s+/).map((p) => p.split(',').map(Number) as [number, number]))
  );
  if (await input.isVisible()) {
    const equation = prompt.split('. ')[0]!;
    const answer =
      skillId === 'math-3-multiply-divide-word-problems'
        ? wordProblemAnswer(prompt)
        : skillId === 'math-3-properties-multiplication'
          ? solveBothSides(equation)
          : skillId === 'math-3-two-step-word-problems'
            ? twoStepAnswer(prompt)
            : skillId === 'math-3-arithmetic-patterns'
              ? patternAnswer(prompt)
              : skillId === 'math-3-mass-liquid-volume'
                ? oneStepAnswer(prompt)
                : skillId === 'math-3-measure-line-plots'
                  ? linePlotAnswer(prompt, figure ?? '')
                  : skillId === 'math-3-scaled-graphs'
                    ? graphAnswer(prompt, figure ?? '')
                    : skillId === 'math-4-tenths-hundredths'
                      ? tenthsAnswer(prompt)
                      : skillId === 'math-4-place-value-times-ten'
                        ? timesTenAnswer(prompt)
                        : skillId === 'math-4-multistep-word-problems'
                          ? multistepAnswer(prompt)
                          : skillId === 'math-4-line-plots-fractions'
                            ? linePlotEighthsAnswer(prompt, figure ?? '')
                            : skillId === 'math-4-angles-add'
                              ? angleAnswer(prompt, figure)
                              : skillId === 'math-5-powers-of-ten'
                                ? powersOfTenAnswer(prompt)
                                : skillId === 'math-5-multiply-multidigit' || skillId === 'math-5-divide-two-digit'
                                  ? multiplyDivideAnswer(prompt)
                                  : skillId === 'math-5-fraction-as-division' || skillId === 'math-5-fraction-multiply-problems'
                                    ? fractionMultiplyAnswer(prompt)
                                    : skillId === 'math-5-convert-units'
                                      ? expressionUnitAnswer(prompt)
                                      : skillId === 'math-5-volume-cubes'
                                        ? cubesIn(figure ?? '')
                                        : skillId === 'math-2-add-four'
                                          ? numbers(prompt).reduce((x, y) => x + y, 0)
                                          : skillId === 'math-5-coordinate-grid'
                                            ? coordinateGridAnswer(prompt, figure ?? '')
                                            : skillId === 'math-6-nets-surface-area'
                                              ? netsAnswer6(prompt, figure ?? '')
                                              : GRADE_SIX.has(skillId)
                                                ? gradeSixAnswer(prompt, figure ?? '')
                                                : GRADE_EIGHT_GEOMETRY.has(skillId)
                                                  ? gradeEightGeometryAnswer(prompt, figure ?? '')
                                                  : solve(equation);
    await input.fill(String(answer));
  } else {
    const isMulti = await multi.isVisible();
    const tiles = (isMulti ? multi : single).getByRole('button');
    const texts = await tiles.locator('span.text-student-text').allInnerTexts();
    const right = correctChoices(skillId, prompt, texts, figure, pictures, polygons);
    if (isMulti) expect(right.length, prompt).toBeGreaterThan(0);
    else expect(right, prompt).toHaveLength(1);
    // By position: a tile's rows of pictures can wrap, which changes its text's spacing.
    for (const text of right) await tiles.nth(texts.indexOf(text)).click();
  }
  const graded = page.waitForResponse((r) => /\/sessions\/[^/]+\/answers$/.test(r.url()) && r.request().method() === 'POST');
  await page.getByRole('button', { name: /submit answer/i }).click();
  const body = (await (await graded).json()) as { data: { isCorrect: boolean } };
  return { prompt, isCorrect: body.data.isCorrect };
}

test.describe('Runtime item families', () => {
  test.beforeEach(async ({ page }) => {
    // Each skill's own grade, read from its id in the test title.
    await registerAndLoginStudent(page, /math-(\w+?)-/.exec(test.info().title)![1]!);
  });

  for (const skillId of SKILL_IDS) test(`every generated ${skillId} question is served, answered and graded correct`, async ({ page }) => {
    await page.goto(`/session?id=${skillId}`);
    await expect(page.locator('.s-card h2')).toBeVisible({ timeout: 10_000 });

    // Four: a session can end on mastery from the fifth answer on.
    // The counter tells questions apart: the same words, description and choices can come back over a differently split shape.
    const shown = async () => {
      const figure = page.locator('.s-card svg[role="img"]');
      const choices = (await page.locator('[role="group"] span.text-student-text').allInnerTexts()).sort().join('|');
      const counter = await page.getByText(/^Question \d+$/).first().innerText();
      return `${counter}|${await page.locator('.s-card h2').first().innerText()}|${(await figure.count()) ? await figure.first().getAttribute('aria-label') : ''}|${choices}`;
    };
    for (let i = 0; i < 4; i++) {
      const before = await shown();
      const { prompt, isCorrect } = await answerCorrectly(page, skillId);
      expect(isCorrect, prompt).toBe(true);
      await expect(page.getByText('Correct!', { exact: true })).toBeVisible();
      await page.getByText('Correct!', { exact: true }).waitFor({ state: 'hidden', timeout: 5_000 });
      await expect.poll(shown).not.toBe(before);
    }
    await expect(page.getByText('Oops! Something broke')).toHaveCount(0);
  });

  for (const skillId of SKILL_IDS) test(`reloading re-serves the same generated ${skillId} question`, async ({ page }) => {
    await page.goto(`/session?id=${skillId}`);
    const prompt = page.locator('.s-card h2');
    const choices = page.locator('[role="group"] span.text-student-text');
    await expect(prompt).toBeVisible({ timeout: 10_000 });
    const figure = page.locator('.s-card svg[role="img"]');
    const before = await prompt.innerText();
    // Text content, which toHaveText compares: a picture tile's innerText loses a space where its rows wrap.
    const choicesBefore = (await choices.allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim());
    const figureBefore = (await figure.count()) ? await figure.first().getAttribute('aria-label') : null;

    await page.reload();

    await expect(prompt).toHaveText(before, { timeout: 10_000 });
    await expect(choices).toHaveText(choicesBefore);
    if (figureBefore) await expect(figure.first()).toHaveAttribute('aria-label', figureBefore);
    else await expect(figure).toHaveCount(0);
  });
});
