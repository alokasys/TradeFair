/**
 * Hand-written questions live in content/items/<subject>/<grade>/<skillId>.json,
 * one file per skill, so they can be reviewed item by item. This loads them
 * into the same document shape the seed-helpers build for generated items.
 *
 * Each item's id is stored in the file (pinned), so fixing a prompt keeps the
 * item's id and its recorded answers; `npm run content:pin-ids` writes ids
 * for new items. `provenance` (who wrote or reviewed an item) stays in the
 * files and is not written to the database.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ajv } from 'ajv';
import { ANSWER_CUES, itemShapeProblems, type AnswerCue } from './content-checks.js';
import { NOW } from './seed-helpers.js';

export const CONTENT_ITEMS_DIR = fileURLToPath(new URL('../../../../content/items/', import.meta.url));

export const text = { type: 'object', properties: { text: { type: 'string', minLength: 1 } }, required: ['text'], additionalProperties: false };
export const itemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', pattern: '^q_[A-Za-z0-9_-]+$' },
    questionType: { enum: ['multiple_choice', 'true_false', 'fill_blank', 'multi_select', 'ordering', 'matching'] },
    prompt: text,
    options: {
      type: 'array',
      items: { type: 'object', properties: { id: { type: 'string' }, content: text, isCorrect: { type: 'boolean' } }, required: ['id', 'content', 'isCorrect'], additionalProperties: false },
    },
    answer: {
      type: 'object',
      properties: { acceptedValues: { type: 'array', items: { type: 'string' }, minItems: 1 }, displayAnswer: { type: 'string' } },
      required: ['acceptedValues', 'displayAnswer'],
      additionalProperties: false,
    },
    minCorrect: { type: 'integer', minimum: 1 },
    items: {
      type: 'array',
      items: { type: 'object', properties: { id: { type: 'string' }, content: text, correctPosition: { type: 'integer' } }, required: ['id', 'content', 'correctPosition'], additionalProperties: false },
    },
    pairs: {
      type: 'array',
      items: {
        type: 'object',
        properties: { leftId: { type: 'string' }, leftContent: text, rightId: { type: 'string' }, rightContent: text },
        required: ['leftId', 'leftContent', 'rightId', 'rightContent'],
        additionalProperties: false,
      },
    },
    explanation: text,
    difficultyTier: { enum: ['easy', 'medium', 'hard'] },
    tags: { type: 'array', items: { type: 'string' } },
    irt: { type: 'object', properties: { a: { type: 'number' }, b: { type: 'number' }, c: { type: 'number' } }, required: ['a', 'b', 'c'], additionalProperties: false },
    // v2 fields (question-bank plan 3.3), optional until items are reviewed.
    status: { enum: ['active', 'draft', 'review'] },
    standards: { type: 'array', items: { type: 'string', pattern: '^(CCSS|NGSS|NCSS)\\.' } },
    dok: { type: 'integer', minimum: 1, maximum: 4 },
    hint: text,
    // A deliberate, reviewed exception to an answer-cue check (db:verify),
    // e.g. a correct "They are the same length" that is naturally longest.
    allowedCues: { type: 'array', items: { enum: [...ANSWER_CUES] }, minItems: 1 },
    provenance: {
      type: 'object',
      properties: {
        source: { type: 'string', minLength: 1 },
        author: { type: 'string' },
        aiAssisted: { type: 'boolean' },
        reviewedBy: { type: 'string' },
        reviewedAt: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}' },
      },
      required: ['source'],
      additionalProperties: false,
    },
  },
  required: ['id', 'questionType', 'prompt', 'explanation', 'difficultyTier', 'tags', 'irt'],
  additionalProperties: false,
};
const fileSchema = {
  type: 'object',
  properties: {
    skillId: { type: 'string', minLength: 1 },
    subject: { enum: ['math', 'ela', 'science', 'social_studies'] },
    gradeLevel: { enum: ['PK', 'K', '1', '2', '3', '4', '5', '6', '7', '8'] },
    items: { type: 'array', items: itemSchema },
  },
  required: ['skillId', 'subject', 'gradeLevel', 'items'],
  additionalProperties: false,
};
const validateFile = new Ajv({ allErrors: true }).compile(fileSchema);

// Ajv's own text omits which property was unexpected; that's the common mistake (a typo).
const schemaErrors = () =>
  (validateFile.errors ?? []).map((e) =>
    e.keyword === 'additionalProperties'
      ? `${e.instancePath || 'file'} has unknown field "${(e.params as { additionalProperty: string }).additionalProperty}"`
      : `${e.instancePath || 'file'} ${e.message}`
  );

export type ContentFile = {
  skillId: string;
  subject: string;
  gradeLevel: string;
  items: Array<Record<string, unknown> & { id: string; prompt: { text: string } }>;
};

/** Answer cues each hand-written item is allowed to have; filled by loadContentItems. */
export const allowedCuesById = new Map<string, AnswerCue[]>();

export function contentFiles(dir = CONTENT_ITEMS_DIR): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const p = join(dir, name);
      return statSync(p).isDirectory() ? contentFiles(p) : name.endsWith('.json') ? [p] : [];
    });
}

/** Parses a content file, naming the file in the error; tolerates a UTF-8 byte-order mark. */
export function readContentFile(path: string): ContentFile {
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, '')) as ContentFile;
  } catch (err) {
    throw new Error(`${path}: not valid JSON (${(err as Error).message})`);
  }
}

// One line per field and one line per option/item/pair, so a review diff
// shows exactly what changed; still plain JSON.
export function formatItems(items: ContentFile['items']): string {
  const field = ([k, v]: [string, unknown]) =>
    Array.isArray(v) && v.length > 0 && typeof v[0] === 'object'
      ? `      ${JSON.stringify(k)}: [\n${v.map((e) => `        ${JSON.stringify(e)}`).join(',\n')}\n      ]`
      : `      ${JSON.stringify(k)}: ${JSON.stringify(v)}`;
  return items.map((item) => `    {\n${Object.entries(item).map(field).join(',\n')}\n    }`).join(',\n');
}

export function formatContentFile(file: ContentFile): string {
  const items = formatItems(file.items);
  const head = ['skillId', 'subject', 'gradeLevel'].map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(file[k as keyof ContentFile])}`);
  return `{\n${head.join(',\n')},\n  "items": [\n${items}\n  ]\n}\n`;
}

/**
 * Gives each item without an id one derived from skill (and passage, for a
 * passage's items) and prompt, skipping
 * any id already in use (an edited item keeps the id of its old prompt).
 * Returns how many it pinned; `used` gains the new ids.
 */
export function pinIds(file: Pick<ContentFile, 'skillId' | 'items'>, used: Set<string>, passageId?: string): number {
  let pinned = 0;
  const scope = passageId ? `${file.skillId}\n${passageId}` : file.skillId;
  file.items = file.items.map((item) => {
    if (item.id) return item;
    let id = '';
    for (let n = 0; !id || used.has(id); n++) {
      id = `q_${createHash('sha256').update(`${scope}\n${item.prompt.text}${n ? `\n${n}` : ''}`).digest('hex').slice(0, 16)}`;
    }
    used.add(id);
    pinned++;
    const { id: _missing, ...rest } = item;
    return { id, ...rest };
  });
  return pinned;
}

/** Every content item as a question document, in file then item order. Throws on any invalid file. */
export function loadContentItems(dir = CONTENT_ITEMS_DIR) {
  const problems: string[] = [];
  const docs: Array<Record<string, unknown> & { id: string; skillId: string; prompt: { text: string } }> = [];
  const idAt = new Map<string, string>();
  const promptAt = new Map<string, string>();

  for (const path of contentFiles(dir)) {
    const rel = relative(dir, path);
    let file: ContentFile;
    try {
      file = readContentFile(path);
    } catch (err) {
      problems.push(`${rel}: ${(err as Error).message.replace(`${path}: `, '')}`);
      continue;
    }
    if (!validateFile(file)) {
      problems.push(...schemaErrors().map((e) => `${rel}: ${e}`));
      continue;
    }
    const expected = [file.subject, file.gradeLevel, `${file.skillId}.json`].join(sep);
    if (rel !== expected) problems.push(`${rel}: should be at ${expected}, from its skillId, subject and gradeLevel`);

    file.items.forEach((item, i) => {
      const where = `${rel} item ${i + 1}`;
      for (const p of itemShapeProblems(item as unknown as Parameters<typeof itemShapeProblems>[0])) problems.push(`${where}: ${p}`);
      if (idAt.has(item.id)) problems.push(`${where}: id ${item.id} is also used by ${idAt.get(item.id)}`);
      idAt.set(item.id, where);
      // The seed merge keys on prompt text; a repeat would silently drop one of the two.
      if (promptAt.has(item.prompt.text)) problems.push(`${where}: same prompt as ${promptAt.get(item.prompt.text)}`);
      promptAt.set(item.prompt.text, where);

      const { provenance: _provenance, allowedCues, status, ...rest } = item;
      if (Array.isArray(allowedCues)) allowedCuesById.set(item.id, allowedCues as AnswerCue[]);
      docs.push({
        ...rest,
        skillId: file.skillId,
        subject: file.subject,
        gradeLevel: file.gradeLevel,
        status: status ?? 'active',
        calibrationStatus: 'uncalibrated',
        responseCount: 0,
        createdAt: NOW,
        updatedAt: NOW,
        createdBy: 'seed',
      });
    });
  }
  if (problems.length) throw new Error(`Invalid content files in ${dir}:\n  ${problems.join('\n  ')}`);
  return docs;
}
