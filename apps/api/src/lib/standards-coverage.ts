/**
 * Standards coverage report: for each official standard, the skills tagged
 * with it and how many questions back them. Skills come from DATABASE_URL,
 * question counts from the seed bank (what `db:seed` writes), and the
 * official lists from content/standards/*.json. Writes
 * content/standards/COVERAGE.md.
 *
 * Run with: DATABASE_URL=... npm run content:coverage
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { FAMILIES } from '../families/families.js';
import { questions } from './seed.js';

type Official = { code: string; grade: string; text?: string; parts?: { code: string }[]; strand?: string };
type StandardsFile = { source: string; retrieved: string; license: string; standards: Official[] };
type Skill = { id: string; subject: string; codes: string[] };

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const GRADES = ['K', '1', '2', '3', '4', '5', '6', '7', '8'];
const NCSS_THEMES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

const load = (file: string) => JSON.parse(readFileSync(`${ROOT}content/standards/${file}`, 'utf8')) as StandardsFile;
const short = (code: string) => code.replace(/^CCSS\.(MATH\.CONTENT|ELA-LITERACY)\.|^NGSS\./, '');
const cell = (s = '', n = 110) => (s.length > n ? `${s.slice(0, n - 1)}…` : s).replace(/\|/g, '\\|');
const pct = (part: number, whole: number) => `${Math.round((100 * part) / whole)}%`;

async function loadSkills(): Promise<{ skills: Skill[]; database: string }> {
  const url = process.env['DATABASE_URL'];
  if (!url) throw new Error('DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const { rows } = await client.query<{ id: string; subject: string; ccss_standards: string[] }>(
      'SELECT id, subject, ccss_standards FROM skills WHERE is_active ORDER BY id'
    );
    const { host, pathname } = new URL(url);
    return { skills: rows.map((r) => ({ id: r.id, subject: r.subject, codes: r.ccss_standards })), database: `${host}${pathname}` };
  } finally {
    await client.end();
  }
}

const questionCount = new Map<string, number>();
for (const q of questions as { skillId: string }[]) questionCount.set(q.skillId, (questionCount.get(q.skillId) ?? 0) + 1);

// A tag on a lettered part (e.g. RF.K.1.D) counts for its parent standard.
// Tags must match an official code exactly; a case-only mismatch is reported,
// because exact-match queries on the column would miss it.
function section(title: string, list: Official[], skills: Skill[], gradeOrder: string[], note?: string) {
  const parentOf = new Map<string, string>();
  for (const s of list) {
    parentOf.set(s.code, s.code);
    for (const p of s.parts ?? []) parentOf.set(p.code, s.code);
  }
  const skillsFor = new Map<string, Set<Skill>>();
  const unknown: string[] = [];
  for (const sk of skills) {
    for (const c of sk.codes) {
      const parent = parentOf.get(c);
      if (parent) skillsFor.set(parent, (skillsFor.get(parent) ?? new Set()).add(sk));
      else unknown.push(`${sk.id}: ${c}${parentOf.has(c.toUpperCase()) ? ' (case differs from the official code)' : ''}`);
    }
  }
  const questionsFor = (code: string) => [...(skillsFor.get(code) ?? [])].reduce((n, sk) => n + (questionCount.get(sk.id) ?? 0), 0);
  // Each family carries its own standards, so it counts only toward those.
  const familiesFor = (code: string) => FAMILIES.filter((f) => f.standards.some((c) => parentOf.get(c) === code)).length;
  const questionsCell = (code: string) => {
    const families = familiesFor(code);
    return `${questionsFor(code)}${families ? ` + ${families} ${families === 1 ? 'family' : 'families'}` : ''}`;
  };

  const summary = ['| Grade | Standards | Covered | Coverage | Questions behind covered standards* |', '|---|---|---|---|---|'];
  const detail: string[] = [];
  let covered = 0;
  for (const g of gradeOrder) {
    const inGrade = list.filter((s) => s.grade === g);
    if (inGrade.length === 0) continue;
    const cov = inGrade.filter((s) => skillsFor.has(s.code));
    covered += cov.length;
    const qs = cov.reduce((n, s) => n + questionsFor(s.code), 0);
    summary.push(`| ${g} | ${inGrade.length} | ${cov.length} | ${pct(cov.length, inGrade.length)} | ${qs.toLocaleString('en-US')} |`);

    detail.push(`### ${title}, grade ${g}`, '', '| Standard | Skills | Questions | Text |', '|---|---|---|---|');
    for (const s of inGrade) {
      const sks = [...(skillsFor.get(s.code) ?? [])];
      const skillCell = sks.length ? sks.map((sk) => `\`${sk.id}\``).join(', ') : '**none**';
      detail.push(`| ${short(s.code)} | ${skillCell} | ${sks.length ? questionsCell(s.code) : '—'} | ${cell(s.text)} |`);
    }
    detail.push('');
  }

  const lines = [`## ${title}`, '', `**${covered} of ${list.length} standards (${pct(covered, list.length)}) have at least one skill.**`, ''];
  lines.push(...summary, '', '\\* A skill tagged with several standards counts toward each of them.', '');
  const strands = [...new Set(list.map((s) => s.strand).filter((s): s is string => Boolean(s)))];
  if (strands.length) {
    lines.push('| Strand | Standards | Covered | Coverage |', '|---|---|---|---|');
    for (const st of strands) {
      const inStrand = list.filter((s) => s.strand === st);
      const cov = inStrand.filter((s) => skillsFor.has(s.code)).length;
      lines.push(`| ${st} | ${inStrand.length} | ${cov} | ${pct(cov, inStrand.length)} |`);
    }
    lines.push('');
  }
  if (note) lines.push(note, '');
  if (unknown.length) lines.push(`**Tags that match no official ${title} standard (${unknown.length}):** ${unknown.map((u) => `\`${u}\``).join(', ')}`, '');
  lines.push(...detail);
  return { lines, covered, total: list.length };
}

const { skills, database } = await loadSkills();
if (skills.length === 0) throw new Error(`No active skills in ${database}; not overwriting COVERAGE.md`);

const math = load('ccss-math.json');
const ela = load('ccss-ela.json');
const ngss = load('ngss-pe.json');
const bySubject = (s: string) => skills.filter((sk) => sk.subject === s);

const mathSec = section('Math (CCSS)', math.standards, bySubject('math'), GRADES);
const elaSec = section('ELA (CCSS)', ela.standards, bySubject('ela'), GRADES,
  'W (writing) and SL (speaking and listening) are mostly production skills; auto-graded practice can only address parts of them.');
const sciSec = section('Science (NGSS)', ngss.standards, bySubject('science'), ['K', '1', '2', '3', '4', '5', '6-8', 'K-2', '3-5']);

const ss = bySubject('social_studies');
const ssCodes = [...new Set(ss.flatMap((sk) => sk.codes))].sort();
const NCSS_CODE = new RegExp(`^NCSS\\.(${NCSS_THEMES.join('|')})\\.[a-z]$`);
const usedThemes = new Set(ssCodes.map((c) => NCSS_CODE.exec(c)?.[1]).filter(Boolean));
const badSs = ss.flatMap((sk) => sk.codes.filter((c) => !NCSS_CODE.test(c)).map((c) => `${sk.id}: ${c}`));
const ssLines = [
  '## Social studies (NCSS themes)',
  '',
  'Not checked against an official list yet: the framework (NCSS/C3, or one state) is an owner decision (question-bank plan, section 7).',
  '',
  `- Skills: ${ss.length}; distinct codes tagged: ${ssCodes.length}.`,
  `- Themes with at least one skill: ${NCSS_THEMES.filter((t) => usedThemes.has(t)).join(', ')}.`,
  `- Themes with no skill: ${NCSS_THEMES.filter((t) => !usedThemes.has(t)).join(', ') || 'none'}.`,
  ...(badSs.length ? [`- **Tags not in the form NCSS.<theme I–X>.<letter> (${badSs.length}):** ${badSs.map((b) => `\`${b}\``).join(', ')}`] : []),
  '',
];

const share = (s: { covered: number; total: number }) => `${s.covered} of ${s.total} (${pct(s.covered, s.total)})`;
const report = [
  '# Standards coverage',
  '',
  'Generated by `npm run content:coverage` (`apps/api/src/lib/standards-coverage.ts`). Don\'t edit by hand.',
  '',
  `- **Skills:** ${skills.length} active skills from \`${database}\`.`,
  `- **Questions:** counted from the seed bank (${questions.length.toLocaleString('en-US')} questions), which may differ from production until its next reseed.`,
  `- **Runtime families** (\`apps/api/src/families/\`, ${FAMILIES.length} in all) make a fresh question each time, so they're counted as families, not questions.`,
  `- **Official lists:** CCSS Math (${math.source}, retrieved ${math.retrieved}); CCSS ELA (${ela.source}, retrieved ${ela.retrieved}); NGSS performance expectations (${ngss.source}, retrieved ${ngss.retrieved}).`,
  '- Counted at the top-level standard. A skill tagged with a lettered part (e.g. RF.K.1.D) counts for its parent.',
  '',
  '| Subject | Standards with at least one skill |',
  '|---|---|',
  `| Math (CCSS) | ${share(mathSec)} |`,
  `| ELA (CCSS) | ${share(elaSec)} |`,
  `| Science (NGSS) | ${share(sciSec)} |`,
  '| Social studies | framework not chosen |',
  '',
  ...mathSec.lines,
  ...elaSec.lines,
  ...sciSec.lines,
  ...ssLines,
  '---',
  '',
  `CCSS text: ${math.license}`,
  '',
  `NGSS: ${ngss.license}`,
  '',
].join('\n');

writeFileSync(`${ROOT}content/standards/COVERAGE.md`, report);
process.stdout.write(`Math ${share(mathSec)}; ELA ${share(elaSec)}; Science ${share(sciSec)}. Wrote content/standards/COVERAGE.md\n`);
