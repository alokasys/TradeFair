/**
 * Pure checks used by verify-content.ts, kept apart so they can be unit-tested
 * without loading and verifying the whole question bank.
 */

const NUM = String.raw`[−-]?\d+(?:,\d{3})*(?:\.\d+)?(?:\s+\d+\/\d+|\/\d+)?`;
// "/" between digits is a fraction bar ("3/4"); with spaces around it, it's division.
const ARITH_RE = new RegExp(
  String.raw`^(\(\s*${NUM}\s*\)|${NUM})\s*([+\-−×x*÷]|(?<=\s)\/(?=\s))\s*(\(\s*${NUM}\s*\)|${NUM})\s*=\s*\?$`
);
const NUMBER_RE = /^(-?)(\d+(?:,\d{3})*(?:\.\d+)?)(?:\s+(\d+)\/(\d+)|\/(\d+))?$/;

export function parseNumber(raw: string): number {
  let s = raw.trim().replace(/−/g, '-');
  const wrapped = /^\((.*)\)$/.exec(s);
  if (wrapped) s = wrapped[1]!.trim();
  const m = NUMBER_RE.exec(s);
  if (!m) return NaN;
  const sign = m[1] ? -1 : 1;
  const whole = Number(m[2]!.replace(/,/g, ''));
  if (m[3] !== undefined) {
    if (!Number.isInteger(whole)) return NaN;
    return sign * (whole + Number(m[3]) / Number(m[4]));
  }
  if (m[5] !== undefined) {
    if (!Number.isInteger(whole) || m[2]!.includes(',')) return NaN;
    return (sign * whole) / Number(m[5]);
  }
  return sign * whole;
}

// Answers sometimes carry a unit ("13 cm"). Remainder notation ("2 R 1") is
// not a single number, so it stays unparsed rather than reading as 2.
export function parseAnswer(raw: string): number {
  const direct = parseNumber(raw);
  if (!Number.isNaN(direct) || /\bR\s*\d/.test(raw)) return direct;
  const withUnit = /^(.+?)\s+[a-zA-Z°%][a-zA-Z°%²³ .]*$/.exec(raw.trim());
  return withUnit ? parseNumber(withUnit[1]!) : NaN;
}

export type Arithmetic = { a: number; op: '+' | '-' | '×' | '÷'; b: number };

export function parseArithmetic(prompt: string): Arithmetic | null {
  const m = ARITH_RE.exec(prompt.trim());
  if (!m) return null;
  const a = parseNumber(m[1]!);
  const b = parseNumber(m[3]!);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  const sym = m[2]!;
  const op = sym === '+' ? '+' : sym === '-' || sym === '−' ? '-' : sym === '÷' || sym === '/' ? '÷' : '×';
  return { a, op, b };
}

/** null: not an "A op B = ?" prompt. NaN: it divides by zero. */
export function recompute(prompt: string): number | null {
  const p = parseArithmetic(prompt);
  if (!p) return null;
  const value = p.op === '+' ? p.a + p.b : p.op === '-' ? p.a - p.b : p.op === '×' ? p.a * p.b : p.a / p.b;
  return Number.isFinite(value) ? value : NaN;
}

export const sameNumber = (x: number, y: number) => Math.abs(x - y) <= 1e-9;

export function correctAnswers(q: {
  questionType: string;
  options?: { isCorrect?: boolean; content?: { text?: unknown } }[];
  answer?: { acceptedValues?: unknown[] };
}): string[] {
  const texts =
    q.questionType === 'fill_blank'
      ? q.answer?.acceptedValues ?? []
      : ['multiple_choice', 'true_false', 'multi_select'].includes(q.questionType)
        ? (q.options ?? []).filter((o) => o.isCorrect).map((o) => o.content?.text)
        : [];
  return texts.filter((t): t is string => typeof t === 'string');
}

// A template can state a rule for the wrong case, or the wrong result, and
// still have the right answer key, which teaches the wrong thing. For
// "A op B = ?" items the explanation is checked against the parsed prompt.
const SIGN_RULE = /(?:^|[.!?]\s+)(adding|subtracting) a (negative|positive)\b/gi;
// Every "= N" not followed by more arithmetic ("= -10 + -7 = -17" yields -17).
// Worked steps ("30 + 20 = 50", "42 tens = 420") state other values too, so
// the check is that the answer is among them, not that one of them is first.
const STATED_RESULT = new RegExp(String.raw`=\s*(${NUM})(?=\s*(?:$|[.,;)](?:\s|$)|[^\d\s+\-−×x*÷\/=.,;]))`, 'g');

export function explanationMismatches(prompt: string, explanation: string): string[] {
  const p = parseArithmetic(prompt);
  if (!p) return [];
  const problems: string[] = [];

  const verb = p.op === '+' ? 'adding' : p.op === '-' ? 'subtracting' : null;
  const sign = p.b < 0 ? 'negative' : p.b > 0 ? 'positive' : null;
  for (const m of explanation.matchAll(SIGN_RULE)) {
    const saidVerb = m[1]!.toLowerCase();
    const saidSign = m[2]!.toLowerCase();
    if (saidVerb !== verb || saidSign !== sign) {
      problems.push(`explanation's rule is about ${saidVerb} a ${saidSign}, but the prompt is ${verb ?? p.op} a ${sign ?? 'zero'}`);
    }
  }

  const expected = recompute(prompt);
  if (expected !== null && !Number.isNaN(expected)) {
    const stated = [...explanation.matchAll(STATED_RESULT)].map((m) => m[1]!).filter((t) => !Number.isNaN(parseNumber(t)));
    if (stated.length > 0 && !stated.some((t) => sameNumber(parseNumber(t), expected))) {
      problems.push(`explanation states ${stated.join(', ')} but never the answer ${expected}`);
    }
  }
  return problems;
}

// Which answer-bearing fields each question type uses. Anything else left on
// an item (an old `answer` after a type change) is sent to students, because
// the student payload only strips the fields its own type uses.
const TYPE_FIELDS: Record<string, string[]> = {
  multiple_choice: ['options'],
  true_false: ['options'],
  multi_select: ['options', 'minCorrect'],
  fill_blank: ['answer'],
  ordering: ['items'],
  matching: ['pairs'],
};
const ANSWER_FIELDS = ['options', 'answer', 'minCorrect', 'items', 'pairs'];
// IRT guessing parameter by type, as the seed helpers set it.
const GUESSING: Record<string, number> = { multiple_choice: 0.25, true_false: 0.5 };
// Choice ids are joined with ':' when a matching answer is submitted.
const CHOICE_ID = /^[A-Za-z0-9_-]+$/;
const GLOSS = /^(.*?)(\S+) \(([^)]+)\)(.*)$/;

type ItemLike = {
  questionType: string;
  options?: { id?: unknown }[];
  items?: { id?: unknown }[];
  pairs?: { leftId?: unknown; rightId?: unknown }[];
  answer?: { acceptedValues?: unknown[] };
  irt?: { c?: unknown };
} & Record<string, unknown>;

/** What is wrong with an item's shape for its question type; empty when it is fine. */
export function itemShapeProblems(q: ItemLike): string[] {
  const problems: string[] = [];
  const uses = TYPE_FIELDS[q.questionType];
  if (!uses) return [`unknown questionType ${q.questionType}`];
  for (const f of ANSWER_FIELDS) {
    if (q[f] !== undefined && !uses.includes(f)) problems.push(`has \`${f}\`, which ${q.questionType} doesn't use (it would reach students)`);
  }
  for (const f of uses) if (q[f] === undefined) problems.push(`${q.questionType} needs \`${f}\``);

  const checkIds = (label: string, ids: unknown[]) => {
    if (ids.some((id) => typeof id !== 'string' || !CHOICE_ID.test(id))) problems.push(`${label} ids must be letters, digits, _ or -`);
    if (new Set(ids).size !== ids.length) problems.push(`${label} ids repeat`);
  };
  if (q.options) checkIds('option', q.options.map((o) => o.id));
  if (q.items) checkIds('item', q.items.map((i) => i.id));
  if (q.pairs) {
    checkIds('pair left', q.pairs.map((p) => p.leftId));
    checkIds('pair right', q.pairs.map((p) => p.rightId));
  }

  const c = q.irt?.c;
  if (typeof c === 'number' && Math.abs(c - (GUESSING[q.questionType] ?? 0)) > 1e-9) {
    problems.push(`irt.c is ${c}; ${q.questionType} uses ${GUESSING[q.questionType] ?? 0}`);
  }

  // Grading is an exact (case-insensitive) match, so a glossed answer like
  // "mechanical (motion) energy" must also accept each variant on its own.
  const accepted = (q.answer?.acceptedValues ?? []).filter((v): v is string => typeof v === 'string');
  const lower = new Set(accepted.map((v) => v.toLowerCase()));
  for (const v of accepted) {
    const m = GLOSS.exec(v);
    if (!m) continue;
    const [, before, word, gloss, after] = m;
    for (const variant of [`${before}${word}${after}`, `${before}${gloss}${after}`]) {
      if (!lower.has(variant.toLowerCase())) problems.push(`accepted value "${v}" needs its variant "${variant}" too`);
    }
  }
  return problems;
}

// A wrong choice worth the same as a right one marks a right answer wrong: 2/10 for 1/5, or
// 0.130 for 0.13. Only a prompt that asks for a form ("in simplest form") makes it a real distractor.
export function equalValueWrongChoices(q: {
  prompt: { text: string };
  options?: { isCorrect?: boolean; content?: { text?: unknown } }[];
}): string[] {
  if (!q.options || /simplest form|simplif|lowest terms/i.test(q.prompt.text)) return [];
  const value = (o: { content?: { text?: unknown } }) => (typeof o.content?.text === 'string' ? parseNumber(o.content.text) : NaN);
  const right = q.options.filter((o) => o.isCorrect).map(value);
  return q.options.filter((o) => !o.isCorrect && right.some((r) => sameNumber(r, value(o)))).map((o) => String(o.content?.text));
}

// A hint is shown before answering, so it must not state the answer. An
// answer the prompt already shows ("7 × ? = 49" → 7) isn't given away by it.
export function hintGivesAnswer(q: {
  questionType: string;
  prompt: { text: string };
  hint?: { text?: unknown };
  options?: { isCorrect?: boolean; content?: { text?: unknown } }[];
  answer?: { acceptedValues?: unknown[] };
}): string | null {
  const hint = typeof q.hint?.text === 'string' ? q.hint.text : '';
  if (!hint || q.questionType === 'true_false') return null;
  const contains = (text: string, term: string) =>
    new RegExp(`(^|[^\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}])`, 'iu').test(text);
  for (const answer of correctAnswers(q).map((a) => a.trim())) {
    // Short words ("on", "yes") turn up in any sentence.
    if (/^\p{L}{1,3}$/u.test(answer)) continue;
    if (contains(hint, answer) && !contains(q.prompt.text, answer)) return answer;
  }
  return null;
}

// Answer cues (Haladyna, Downing & Rodriguez 2002), with the thresholds the
// 2026-10-28 question-bank plan measured. Three let a student find the answer
// without the content; restated-explanation is feedback that doesn't teach
// (explanations are only shown after answering).
export const ANSWER_CUES = ['longest-correct', 'absolute-distractor', 'restated-explanation', 'all-none-of-above'] as const;
export type AnswerCue = (typeof ANSWER_CUES)[number];
const ABSOLUTE = /\b(always|never|absolutely|completely|entirely|only)\b/i;
const ALL_NONE = /\b(all|none) of the above\b/i;
const VERDICT = /\b(is|was) (the )?correct( answer)?\b|^(the )?(correct )?answer( is)?:?/gi;
// Words that carry a verdict but no reason ("Yes, that statement is correct.").
const FILLER = new Set(['yes', 'no', 'that', 'this', 'the', 'statement', 'it', 'true', 'false', 'right', 'wrong', 'so', 'indeed']);
const normalize = (t: string) => t.toLowerCase().replace(VERDICT, ' ').replace(/["'“”‘’.,;:!()—–-]/g, ' ').replace(/\s+/g, ' ').trim();
const onlyFiller = (t: string) => normalize(t).split(' ').every((w) => w === '' || FILLER.has(w));

export function answerCues(q: {
  questionType: string;
  options?: { isCorrect?: boolean; content?: { text?: unknown } }[];
  explanation?: { text?: unknown };
}): AnswerCue[] {
  const cues: AnswerCue[] = [];
  const options = (q.options ?? []).map((o) => ({ correct: o.isCorrect === true, text: typeof o.content?.text === 'string' ? o.content.text : '' }));
  const correct = options.filter((o) => o.correct);
  const explanation = typeof q.explanation?.text === 'string' ? q.explanation.text : '';

  // Nothing beyond the answer itself: "<correct option> is correct.", "The answer is <it>."
  if (correct.length === 1 && explanation && (normalize(explanation) === normalize(correct[0]!.text) || onlyFiller(explanation))) {
    cues.push('restated-explanation');
  }
  if (options.some((o) => ALL_NONE.test(o.text))) cues.push('all-none-of-above');
  if (q.questionType !== 'multiple_choice' || options.length < 3 || correct.length !== 1) return cues;

  const right = correct[0]!.text;
  const longestOther = Math.max(...options.filter((o) => !o.correct).map((o) => o.text.length));
  if (right.length >= longestOther * 1.25 && right.length - longestOther >= 8) cues.push('longest-correct');
  // An absolute word only points away from an option when the right one has none.
  if (!ABSOLUTE.test(right) && options.some((o) => !o.correct && ABSOLUTE.test(o.text))) cues.push('absolute-distractor');
  return cues;
}

/**
 * Sentences in a passage's paragraphs. text-readability misses a sentence
 * that ends inside quotation marks ("Go away."), so it read dialogue as a few
 * very long sentences and put fables at a grade 10 to 16 reading level. Here a
 * sentence ends at . ! or ?, with any closing quotes, followed by the end of
 * the paragraph or by a capital letter or an opening quote: `"Stop!" said the
 * cat.` is one sentence. A title such as "Mrs." doesn't end one.
 */
export function sentenceCount(paragraphs: string[]): number {
  const end = /(?<!\b(?:Mr|Mrs|Ms|Dr|St))[.!?]+["'”’)]*(?=\s+["'“‘(]?[A-Z]|\s*$)/g;
  return paragraphs.reduce((n, p) => n + Math.max(1, (p.match(end) ?? []).length), 0);
}
