/**
 * Mechanical QA over the full merged question bank (hand-written content/items/
 * plus seed-generated.ts, merged in seed.ts), run before seeding to production. Catches what manual
 * review can't realistically catch at this volume: structural defects, near-
 * duplicate prompts, prompts written above their stated grade's reading level,
 * and arithmetic answers that don't match independent recomputation.
 *
 * This does NOT verify curriculum correctness (is this actually a 3rd-grade
 * fact, does it match the cited standard) — that stays a human judgment call.
 *
 * Run with: npx tsx src/lib/verify-content.ts
 */
import { Ajv } from 'ajv';
import stringSimilarity from 'string-similarity';
import rs from 'text-readability';
import { questions, skippedGenerated } from './seed.js';
import { allowedCuesById } from './content-items.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { answerCues, correctAnswers, equalValueWrongChoices, explanationMismatches, hintGivesAnswer, itemShapeProblems, parseAnswer, recompute, sameNumber, sentenceCount } from './content-checks.js';

// ── Structural schema ───────────────────────────────────────────────────────

const ajv = new Ajv({ allErrors: true });

const optionSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    content: { type: 'object', properties: { text: { type: 'string', minLength: 1 } }, required: ['text'] },
    isCorrect: { type: 'boolean' },
  },
  required: ['id', 'content', 'isCorrect'],
};

const questionSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', minLength: 1 },
    skillId: { type: 'string', minLength: 1 },
    subject: { type: 'string', enum: ['math', 'ela', 'science', 'social_studies'] },
    gradeLevel: { type: 'string', enum: ['PK', 'K', '1', '2', '3', '4', '5', '6', '7', '8'] },
    questionType: {
      type: 'string',
      enum: ['multiple_choice', 'true_false', 'fill_blank', 'multi_select', 'ordering', 'matching'],
    },
    prompt: { type: 'object', properties: { text: { type: 'string', minLength: 3 } }, required: ['text'] },
    explanation: { type: 'object', properties: { text: { type: 'string', minLength: 3 } }, required: ['text'] },
  },
  required: ['id', 'skillId', 'subject', 'gradeLevel', 'questionType', 'prompt', 'explanation'],
};

// ajv 8's validators narrow their argument's type; the loop below reads questions as plain data.
const validateBase = ajv.compile<any>(questionSchema);
const validateOption = ajv.compile(optionSchema);

type Finding = { severity: 'error' | 'warn'; skillId: string; id: string; message: string };

const findings: Finding[] = [];

function flag(sev: Finding['severity'], q: { id: string; skillId: string }, message: string) {
  findings.push({ severity: sev, skillId: q.skillId, id: q.id, message });
}

// ── 1. Structural validation (ajv + per-type invariants) ───────────────────
// Later sections read prompt and explanation text, so they only visit
// questions that pass the base schema; the rest are already reported here.

const valid: any[] = [];

for (const q of questions as any[]) {
  if (!validateBase(q)) {
    flag('error', q, `Schema violation: ${ajv.errorsText(validateBase.errors)}`);
    continue;
  }
  valid.push(q);
  for (const problem of itemShapeProblems(q)) flag('error', q, problem);
  for (const text of equalValueWrongChoices(q)) flag('error', q, `Wrong choice "${text}" is worth the same as a right one`);

  // The session UI shows its own verdict; an explanation that opens with one
  // contradicts it after a wrong answer (seed-helpers strips these).
  if (/^(Correct|Not quite)\b/.test(q.explanation.text.trim())) flag('error', q, `Explanation opens with a verdict: "${q.explanation.text.slice(0, 40)}"`);

  switch (q.questionType) {
    case 'multiple_choice': {
      const opts = q.options ?? [];
      if (opts.length !== 4) flag('error', q, `multiple_choice has ${opts.length} options, expected 4`);
      for (const o of opts) if (!validateOption(o)) flag('error', q, `Bad option: ${ajv.errorsText(validateOption.errors)}`);
      const correct = opts.filter((o: any) => o.isCorrect);
      if (correct.length !== 1) flag('error', q, `multiple_choice has ${correct.length} correct options, expected exactly 1`);
      const texts = opts.map((o: any) => o.content.text);
      if (new Set(texts).size !== texts.length) flag('error', q, `Duplicate option text: ${JSON.stringify(texts)}`);
      break;
    }
    case 'true_false': {
      const opts = q.options ?? [];
      if (q.prompt.text.trim().endsWith('?')) flag('error', q, 'true_false prompt is a question; True/False needs a statement');
      if (opts.length !== 2) flag('error', q, `true_false has ${opts.length} options, expected 2`);
      const correct = opts.filter((o: any) => o.isCorrect);
      if (correct.length !== 1) flag('error', q, `true_false has ${correct.length} correct options, expected exactly 1`);
      break;
    }
    case 'fill_blank': {
      const vals: string[] = q.answer?.acceptedValues ?? [];
      if (vals.length === 0) flag('error', q, 'fill_blank has no acceptedValues');
      if (!q.answer?.displayAnswer) flag('error', q, 'fill_blank missing displayAnswer');
      // Grading is a case-insensitive exact match, ignoring the commas in 3,400 (SessionService.evaluateAnswer).
      if (vals.length > 0) {
        const shortest = Math.min(...vals.map((v) => v.trim().split(/\s+/).length));
        if (shortest >= 5) flag('error', q, `fill_blank's shortest accepted answer is ${shortest} words — nobody types that exactly; use multiple_choice`);
        if (vals.every((v) => v.includes('('))) flag('error', q, `fill_blank only accepts answers with a parenthetical gloss: ${JSON.stringify(vals)}`);
      }
      if ((q.tags ?? []).includes('capitalization')) flag('error', q, 'fill_blank cannot test capitalization — grading ignores case');
      break;
    }
    case 'multi_select': {
      const opts = q.options ?? [];
      const correct = opts.filter((o: any) => o.isCorrect);
      if (correct.length === 0) flag('error', q, 'multi_select has 0 correct options');
      if (q.minCorrect !== correct.length) flag('error', q, `minCorrect (${q.minCorrect}) does not match actual correct count (${correct.length})`);
      const texts = opts.map((o: any) => o.content.text);
      if (new Set(texts).size !== texts.length) flag('error', q, `Duplicate option text: ${JSON.stringify(texts)}`);
      break;
    }
    case 'ordering': {
      const items = q.items ?? [];
      if (items.length < 2) flag('error', q, `ordering has ${items.length} items, expected >= 2`);
      const positions = items.map((it: any) => it.correctPosition).sort((a: number, b: number) => a - b);
      const expected = items.map((_: any, i: number) => i);
      if (JSON.stringify(positions) !== JSON.stringify(expected)) flag('error', q, `ordering correctPosition values are not a clean 0..n-1 permutation: ${JSON.stringify(positions)}`);
      break;
    }
    case 'matching': {
      const pairs = q.pairs ?? [];
      if (pairs.length < 2) flag('error', q, `matching has ${pairs.length} pairs, expected >= 2`);
      break;
    }
  }
}

// A repeated id would make the reseed refuse the whole bank.
// Generated ids come from skill + prompt; hand-written ones are pinned in
// their content files.
{
  const firstIndex = new Map<string, number>();
  (questions as any[]).forEach((q, i) => {
    const first = firstIndex.get(q.id);
    if (first !== undefined) flag('error', q, `Duplicate question id ${q.id}: bank entries #${first} and #${i} ("${q.prompt?.text}")`);
    else firstIndex.set(q.id, i);
  });
}

// ── 2. Near-duplicate prompt detection (within skill, exact dupes already
//    excluded by seed.ts's seenPrompts merge) ───────────────────────────────
//
// Raw prompt-text similarity alone is the wrong signal here: templated
// generation intentionally produces prompts that differ by only a digit or
// two ("the hour hand points to 1" vs "...points to 3"), which score high on
// string similarity but are legitimately different questions with different
// correct answers. The actual bug pattern this is meant to catch (a loop
// variable not actually making it into the prompt, freezing both the prompt
// AND the answer) shows up as near-identical prompts that ALSO share the
// same correct answer — so that combination is what gets flagged.

function answerKey(q: any): string {
  switch (q.questionType) {
    case 'ordering':
      return (q.items ?? []).slice().sort((a: any, b: any) => a.correctPosition - b.correctPosition).map((it: any) => it.content?.text).join('|');
    case 'matching':
      return (q.pairs ?? []).map((p: any) => `${p.leftContent?.text}=${p.rightContent?.text}`).sort().join('|');
    default:
      return correctAnswers(q).sort().join('|');
  }
}

const SIMILARITY_THRESHOLD = 0.92;
const MAX_SKILL_SIZE_FOR_PAIRWISE = 1500; // combinatorially-generated skills above this are template-unique by construction

// A passage's questions are compared with each other only: "What is the
// lesson of this fable?" asked of two fables is two questions.
const bySkill = new Map<string, { id: string; skillId: string; text: string; answer: string }[]>();
for (const q of valid) {
  const group = q.passage ? `${q.skillId} ${q.passage.id}` : q.skillId;
  const list = bySkill.get(group) ?? [];
  list.push({ id: q.id, skillId: q.skillId, text: q.prompt.text, answer: answerKey(q) });
  bySkill.set(group, list);
}

for (const items of bySkill.values()) {
  if (items.length > MAX_SKILL_SIZE_FOR_PAIRWISE) continue;
  // Bucket by answer first — same-answer pairs are the only ones worth the
  // O(n^2) string-similarity cost, and this also cuts total comparisons by
  // orders of magnitude on large skills.
  const byAnswer = new Map<string, typeof items>();
  for (const it of items) {
    const list = byAnswer.get(it.answer) ?? [];
    list.push(it);
    byAnswer.set(it.answer, list);
  }
  for (const group of byAnswer.values()) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const sim = stringSimilarity.compareTwoStrings(group[i]!.text, group[j]!.text);
        if (sim >= SIMILARITY_THRESHOLD) {
          flag('warn', group[j]!, `Near-duplicate of ${group[i]!.id}, same answer (similarity ${sim.toFixed(2)}): "${group[i]!.text}" / "${group[j]!.text}"`);
        }
      }
    }
  }
}

// ── 3. Reading-level check (Flesch-Kincaid grade vs. stated gradeLevel) ────

const GRADE_NUM: Record<string, number> = { PK: -1, K: 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8 };
const READING_LEVEL_SLACK = 3; // word-problem phrasing legitimately reads a few grades above the arithmetic itself

for (const q of valid) {
  const text = q.prompt.text;
  // Skip prompts that are mostly numbers/symbols (e.g. "7 - 1 = ?") — FK
  // scoring is meaningless without real sentence structure.
  const wordCount = text.split(/\s+/).filter((w: string) => /[a-zA-Z]{2,}/.test(w)).length;
  if (wordCount < 6) continue;
  const fk = rs.fleschKincaidGrade(text);
  const target = GRADE_NUM[q.gradeLevel] ?? 0;
  if (fk - target > READING_LEVEL_SLACK) {
    flag('warn', q, `Reading level ${fk.toFixed(1)} is ${(fk - target).toFixed(1)} grades above stated grade ${q.gradeLevel}: "${text}"`);
  }
}

// ── 3b. Reading passages: length, and text complexity ──────────────────────
// Flesch-Kincaid ranges are the CCSS grade bands (Supplemental Information
// for Appendix A, Figure 1). Its footnote 8 says Flesch-Kincaid scores vary
// with the program, so a passage outside its band is a warning. The word
// ranges are ours, and a whole poem may be as short as 50 words; K–1
// passages are read aloud, so they have no FK band. The supplement also says
// quantitative measures can't be used on poetry or drama, so neither gets an
// FK band: a poem has no sentences for FK to count, and a play's short spoken
// lines score far below its real difficulty. Grades 4–5 run to 1,200 words
// because a whole myth for that age, Baldwin's "The Wonderful Weaver", is
// 1,102; grades 6–8 stay above them.

const PASSAGE_BANDS: Record<string, { words: [number, number]; fk?: [number, number] }> = {
  K: { words: [40, 300] },
  '1': { words: [40, 300] },
  '2': { words: [120, 700], fk: [1.98, 5.34] },
  '3': { words: [120, 700], fk: [1.98, 5.34] },
  '4': { words: [200, 1200], fk: [4.51, 7.73] },
  '5': { words: [200, 1200], fk: [4.51, 7.73] },
  '6': { words: [300, 1500], fk: [6.51, 10.34] },
  '7': { words: [300, 1500], fk: [6.51, 10.34] },
  '8': { words: [300, 1500], fk: [6.51, 10.34] },
};

const passages = new Map<string, any>();
for (const q of valid) if (q.passage && !passages.has(q.passage.id)) passages.set(q.passage.id, q);
for (const q of passages.values()) {
  const band = PASSAGE_BANDS[q.gradeLevel];
  const where = { id: `passage ${q.passage.id}`, skillId: q.skillId };
  if (!band) {
    flag('error', where, `No passage band for grade ${q.gradeLevel}`);
    continue;
  }
  const text = q.passage.paragraphs.join('\n\n');
  const words = text.split(/\s+/).filter((w: string) => /[A-Za-z0-9]/.test(w)).length;
  const min = q.passage.kind === 'poem' ? 50 : band.words[0];
  if (words < min || words > band.words[1]) {
    flag('error', where, `${words} words; a grade ${q.gradeLevel} ${q.passage.kind} passage needs ${min} to ${band.words[1]}`);
  }
  if (band.fk && q.passage.kind !== 'poem' && q.passage.kind !== 'drama') {
    const lexicon = rs.lexiconCount(text);
    const fk = (0.39 * lexicon) / sentenceCount(q.passage.paragraphs) + (11.8 * rs.syllableCount(text)) / lexicon - 15.59;
    if (fk < band.fk[0] || fk > band.fk[1]) {
      flag('warn', where, `Flesch-Kincaid ${fk.toFixed(1)} is outside the grade ${q.gradeLevel} band, ${band.fk[0]} to ${band.fk[1]}`);
    }
  }
}

// ── 4. Independent arithmetic re-check for "A op B = ?" prompts ────────────
// Both sides are parsed to numbers (content-checks.ts), so "2/16" and "1/8"
// compare equal.

let arithmeticItems = 0;
let arithmeticSkipped = 0;
for (const q of valid) {
  const expected = recompute(q.prompt.text);
  if (expected === null) continue;
  if (Number.isNaN(expected)) {
    flag('error', q, `Prompt divides by zero: "${q.prompt.text}"`);
    continue;
  }
  const stated = correctAnswers(q).map((t) => ({ t, v: parseAnswer(t) })).filter((s) => !Number.isNaN(s.v));
  if (stated.length === 0) {
    arithmeticSkipped++;
    continue;
  }
  arithmeticItems++;
  for (const s of stated) {
    if (!sameNumber(s.v, expected)) {
      flag('error', q, `Arithmetic mismatch: "${q.prompt.text}" marked correct as ${s.t}, independently recomputed as ${expected}`);
    }
  }
}

// ── 5. Explanation consistent with its item ────────────────────────────────

for (const q of valid) {
  for (const problem of explanationMismatches(q.prompt.text, q.explanation.text)) {
    flag('error', q, `${problem[0]!.toUpperCase()}${problem.slice(1)}: "${q.prompt.text}" / "${q.explanation.text}"`);
  }
}

// ── 5b. Hints are shown before answering, so they never state the answer ──

for (const q of valid) {
  const item = q as Parameters<typeof hintGivesAnswer>[0];
  const given = hintGivesAnswer(item);
  if (given !== null) flag('error', q, `Hint gives away the answer "${given}": "${q.prompt.text}" / "${String(item.hint?.text)}"`);
}

// ── Baselines: known debt recorded in a file; any change must be explicit ──
// Each line is `key<TAB>display`. The key identifies an entry (ids, never
// prompt text, so editing a prompt doesn't make an entry look new); display
// is for humans, with tabs and newlines escaped.

type Entry = { key: string; display: string };
const escape = (t: string) => t.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n');

function compareWithBaseline(opts: {
  file: string;
  label: string;
  entries: Entry[];
  /** 'all' records every current entry; 'shrink' only drops entries that no longer apply. */
  accept: 'none' | 'shrink' | 'all';
  acceptHint: string;
  addedMeans: string;
}) {
  const path = fileURLToPath(new URL(`../../../../content/${opts.file}`, import.meta.url));
  const current = new Map(opts.entries.map((e) => [e.key, e.display]));
  let accepted = new Map<string, string>();
  try {
    accepted = new Map(readFileSync(path, 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('\t')), l.slice(l.indexOf('\t') + 1)]));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
  }

  if (opts.accept !== 'none') {
    // A baseline written while other checks fail could record half-fixed state.
    if (findings.some((f) => f.severity === 'error')) {
      flag('error', { id: '-', skillId: opts.label }, `Not updating content/${opts.file}: fix the errors above first.`);
    } else {
      const keep = [...current].filter(([k]) => opts.accept === 'all' || accepted.has(k));
      writeFileSync(path, keep.sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, d]) => `${k}\t${d}`).join('\n') + '\n');
      console.log(`Updated content/${opts.file}: ${keep.length} entries.`);
      accepted = new Map(keep);
    }
  }

  const added = [...current.keys()].filter((k) => !accepted.has(k));
  const stale = [...accepted.keys()].filter((k) => !current.has(k));
  const show = (keys: string[], from: Map<string, string>) => keys.slice(0, 10).map((k) => from.get(k)).join('; ');
  if (added.length) {
    flag('error', { id: '-', skillId: opts.label }, `${added.length} new: ${show(added, current)}. ${opts.addedMeans}`);
  }
  if (stale.length) {
    flag('error', { id: '-', skillId: opts.label },
      `${stale.length} entr${stale.length === 1 ? 'y' : 'ies'} in content/${opts.file} no longer appl${stale.length === 1 ? 'ies' : 'y'} (${show(stale, accepted)}). Run: ${opts.acceptHint}`);
  }
}

// ── 6. Generated questions the merge skipped ───────────────────────────────
// The merge drops a generated question whose prompt or id is already in the
// bank. Compared against a committed list, so a newly lost question fails CI.

compareWithBaseline({
  file: 'generated-skips.tsv',
  label: 'seed-generated.ts',
  entries: skippedGenerated.map((q) => ({ key: q.id, display: escape(`${q.skillId}: ${q.prompt.text}`) })),
  accept: process.argv.includes('--accept-skipped') ? 'all' : 'none',
  acceptHint: 'npm run db:verify -- --accept-skipped',
  addedMeans:
    'Each newly skipped generated question collides by prompt or id with one already in the bank, and is lost. ' +
    'If that is intended, run: npm run db:verify -- --accept-skipped',
});

// ── 7. Answer cues ──────────────────────────────────────────────────────────
// content-checks.ts answerCues. The questions that had one on 2026-10-29 are
// recorded in content/cue-baseline.tsv as known debt; a question that newly
// has one fails CI. A deliberate exception on a hand-written item goes in its
// content file (`allowedCues`). After fixes, shrink the list with
// --accept-cues; --accept-cues=all also records new entries.

{
  const entries: Entry[] = [];
  const bySubject = new Map<string, { items: number; cued: number; byCue: Map<string, number> }>();
  const bySkill = new Map<string, { mc: number; longest: number }>();
  for (const q of valid) {
    const allowed = allowedCuesById.get(q.id) ?? [];
    const cues = answerCues(q).filter((c) => !allowed.includes(c));
    const r = bySubject.get(q.subject) ?? { items: 0, cued: 0, byCue: new Map<string, number>() };
    r.items++;
    if (cues.length) r.cued++;
    for (const c of cues) {
      r.byCue.set(c, (r.byCue.get(c) ?? 0) + 1);
      entries.push({ key: `${q.id}|${c}`, display: escape(`${q.skillId} [${c}]: ${q.prompt.text}`) });
    }
    bySubject.set(q.subject, r);
    if (q.questionType === 'multiple_choice') {
      const k = bySkill.get(q.skillId) ?? { mc: 0, longest: 0 };
      k.mc++;
      if (cues.includes('longest-correct')) k.longest++;
      bySkill.set(q.skillId, k);
    }
  }

  console.log('Answer cues by subject (questions with any cue / questions):');
  for (const [subject, r] of [...bySubject].sort()) {
    const detail = [...r.byCue].sort().map(([c, n]) => `${c} ${n}`).join(', ');
    console.log(`  ${subject}: ${r.cued} / ${r.items} (${((100 * r.cued) / r.items).toFixed(1)}%)${detail ? ` — ${detail}` : ''}`);
  }
  // The plan's line: a correct option clearly longest in at most 5% of a skill's multiple-choice items.
  const over = [...bySkill].map(([skill, k]) => ({ skill, pct: (100 * k.longest) / k.mc, ...k })).filter((k) => k.pct > 5).sort((a, b) => b.pct - a.pct);
  console.log(`Skills over 5% longest-correct: ${over.length}${over.length ? `; worst: ${over.slice(0, 10).map((k) => `${k.skill} ${k.pct.toFixed(0)}% (${k.longest}/${k.mc})`).join(', ')}` : ''}\n`);

  const arg = process.argv.find((a) => a.startsWith('--accept-cues'));
  compareWithBaseline({
    file: 'cue-baseline.tsv',
    label: 'answer-cues',
    entries,
    accept: arg === '--accept-cues=all' ? 'all' : arg === '--accept-cues' ? 'shrink' : 'none',
    acceptHint: 'npm run db:verify -- --accept-cues',
    addedMeans:
      'A new cue gives the answer away (or, for restated-explanation, an explanation that teaches nothing). Fix the item. ' +
      'For a deliberate exception on a hand-written item, list the cue in its `allowedCues`.',
  });
}

// ── Report ───────────────────────────────────────────────────────────────

const errors = findings.filter((f) => f.severity === 'error');
const warnings = findings.filter((f) => f.severity === 'warn');

console.log(
  `Checked ${questions.length} questions. Recomputed the answers of ${arithmeticItems} arithmetic items` +
    ` (${arithmeticSkipped} more have no numeric answer to compare).\n`
);

if (warnings.length > 0) {
  console.log(`── ${warnings.length} warning(s) ──`);
  for (const f of warnings) console.log(`  [${f.skillId}] ${f.id}: ${f.message}`);
  console.log();
}

if (errors.length > 0) {
  console.log(`── ${errors.length} error(s) ──`);
  for (const f of errors) console.log(`  [${f.skillId}] ${f.id}: ${f.message}`);
  console.log();
  process.exitCode = 1;
} else {
  console.log('No structural, arithmetic or explanation errors found.');
}
