/**
 * Reading passages live in content/passages/<subject>/<grade>/<passageId>.json,
 * one passage per file with its questions inline. Each question document gets a
 * copy of the passage (shared-types `Passage`), so it is served, resumed and
 * archived like any other question, and editing the passage replaces all of
 * its questions on the next reseed.
 *
 * Sources: public-domain texts (published in the US 96 or more years ago) or
 * original ones. A public-domain passage records the work and copy it came
 * from, and shows an attribution to students.
 */
import { readFileSync } from 'node:fs';
import { relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ajv } from 'ajv';
import type { Passage } from '@cognimesh/shared-types';
import {
  allowedCuesById,
  contentFiles,
  formatItems,
  itemSchema,
  type ContentFile,
} from './content-items.js';
import { itemShapeProblems, type AnswerCue } from './content-checks.js';
import { NOW } from './seed-helpers.js';

export const CONTENT_PASSAGES_DIR = fileURLToPath(
  new URL('../../../../content/passages/', import.meta.url)
);

// US copyright for works published 1927–1977 runs 95 years and ends with that
// calendar year, so a work becomes public domain on January 1 of its 96th year.
export const lastPublicDomainYear = (today = new Date()) => today.getUTCFullYear() - 96;

export const PASSAGE_ITEMS = { min: 4, max: 6 } as const;

const sourceSchema = {
  oneOf: [
    {
      type: 'object',
      properties: {
        type: { const: 'public-domain' },
        author: { type: 'string', minLength: 1 },
        work: { type: 'string', minLength: 1 },
        published: { type: 'integer' },
        url: { type: 'string', pattern: '^https://' },
        note: { type: 'string' },
      },
      required: ['type', 'author', 'work', 'published', 'url'],
      additionalProperties: false,
    },
    {
      type: 'object',
      properties: {
        type: { const: 'original' },
        author: { type: 'string', minLength: 1 },
        aiAssisted: { type: 'boolean' },
        reviewedBy: { type: 'string' },
        reviewedAt: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}' },
        note: { type: 'string' },
      },
      required: ['type', 'author'],
      additionalProperties: false,
    },
  ],
};

const passageSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' },
    skillId: { type: 'string', minLength: 1 },
    subject: { enum: ['ela'] },
    gradeLevel: { enum: ['PK', 'K', '1', '2', '3', '4', '5', '6', '7', '8'] },
    title: { type: 'string', minLength: 1 },
    kind: { enum: ['literary', 'informational', 'poem', 'drama'] },
    attribution: { type: 'string', minLength: 1 },
    source: sourceSchema,
    paragraphs: { type: 'array', items: { type: 'string', minLength: 1 }, minItems: 1 },
    headings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          before: { type: 'integer', minimum: 1 },
          text: { type: 'string', minLength: 1 },
        },
        required: ['before', 'text'],
        additionalProperties: false,
      },
      minItems: 1,
    },
    items: { type: 'array', items: itemSchema, minItems: 1 },
  },
  required: [
    'id',
    'skillId',
    'subject',
    'gradeLevel',
    'title',
    'kind',
    'source',
    'paragraphs',
    'items',
  ],
  additionalProperties: false,
};
const validatePassage = new Ajv({ allErrors: true }).compile(passageSchema);

export type PassageFile = Omit<ContentFile, 'items'> & {
  id: string;
  title: string;
  kind: Passage['kind'];
  attribution?: string;
  source: { type: 'public-domain'; published: number } | { type: 'original' };
  paragraphs: string[];
  headings?: Array<{ before: number; text: string }>;
  items: ContentFile['items'];
};

export function readPassageFile(path: string): PassageFile {
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, '')) as PassageFile;
  } catch (err) {
    throw new Error(`${path}: not valid JSON (${(err as Error).message})`);
  }
}

// Fields one per line, and one line per paragraph and per item field, so a
// review diff shows exactly what changed.
export function formatPassageFile(file: PassageFile): string {
  const items = formatItems(file.items);
  const { items: _items, paragraphs, ...head } = file;
  const headLines = Object.entries(head).map(
    ([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`
  );
  const paras = paragraphs.map((p) => `    ${JSON.stringify(p)}`).join(',\n');
  return `{\n${headLines.join(',\n')},\n  "paragraphs": [\n${paras}\n  ],\n  "items": [\n${items}\n  ]\n}\n`;
}

/**
 * Every paragraph or stanza a text cites, by the word it uses: "paragraph 3",
 * "paragraphs 2 and 4", "stanzas 1–3" (1, 2 and 3). The session page finds
 * the evidence to mark the same way.
 */
export function citedSections(
  textToSearch: string
): Array<{ word: 'paragraph' | 'stanza'; n: number }> {
  const found: Array<{ word: 'paragraph' | 'stanza'; n: number }> = [];
  for (const m of textToSearch.matchAll(
    /\b(paragraph|stanza)s?\s+(\d+(?:\s*(?:,|and|or|to|–|-)\s*\d+)*)/gi
  )) {
    const word = m[1]!.toLowerCase() as 'paragraph' | 'stanza';
    const parts = m[2]!.split(/\s*(,|and|or|to|–|-)\s*/);
    for (let k = 0; k < parts.length; k += 2) {
      const n = Number(parts[k]);
      const from = k > 0 && /^(to|–|-)$/.test(parts[k - 1]!) ? found[found.length - 1]!.n + 1 : n;
      for (let x = from; x <= n; x++) found.push({ word, n: x });
    }
  }
  return found;
}

const STRAND_FOR_KIND: Record<Passage['kind'], string> = {
  literary: 'RL',
  poem: 'RL',
  drama: 'RL',
  informational: 'RI',
};

/** Problems with one passage file, beyond its schema. */
export function passageProblems(file: PassageFile, today = new Date()): string[] {
  const problems: string[] = [];
  if (file.source.type === 'public-domain') {
    if (file.source.published > lastPublicDomainYear(today)) {
      problems.push(
        `published ${file.source.published}, after ${lastPublicDomainYear(today)}, so it isn't public domain in the US yet`
      );
    }
    if (!file.attribution) problems.push('a public-domain passage needs an attribution');
  }

  (file.headings ?? []).forEach((h, i, all) => {
    if (h.before > file.paragraphs.length)
      problems.push(
        `heading "${h.text}" comes before paragraph ${h.before}, but there are ${file.paragraphs.length}`
      );
    if (i > 0 && h.before <= all[i - 1]!.before)
      problems.push(`heading "${h.text}" is out of order`);
  });

  const active = file.items.filter((i) => (i['status'] ?? 'active') === 'active');
  if (
    active.length > 0 &&
    (active.length < PASSAGE_ITEMS.min || active.length > PASSAGE_ITEMS.max)
  ) {
    problems.push(
      `has ${active.length} active questions; a passage needs ${PASSAGE_ITEMS.min} to ${PASSAGE_ITEMS.max}`
    );
  }
  const deep = active.filter(
    (i) => typeof i['dok'] === 'number' && (i['dok'] as number) >= 2
  ).length;
  if (deep * 2 < active.length)
    problems.push(
      `only ${deep} of ${active.length} active questions are DOK 2 or above; at least half must be`
    );

  const word = file.kind === 'poem' ? 'stanza' : 'paragraph';
  const standard = new RegExp(
    `^CCSS\\.ELA-LITERACY\\.${STRAND_FOR_KIND[file.kind]}\\.${file.gradeLevel}\\.\\d+`
  );
  const prompts = new Set<string>();
  file.items.forEach((item, i) => {
    const where = `item ${i + 1}`;
    if (prompts.has(item.prompt.text))
      problems.push(`${where}: same prompt as an earlier question on this passage`);
    prompts.add(item.prompt.text);
    const standards = item['standards'] as string[] | undefined;
    if (!standards?.length) problems.push(`${where}: needs its standards`);
    for (const s of standards ?? [])
      if (!standard.test(s))
        problems.push(
          `${where}: ${s} isn't a ${STRAND_FOR_KIND[file.kind]}.${file.gradeLevel} standard`
        );
    if (item['dok'] === undefined) problems.push(`${where}: needs its dok`);

    const texts = [
      JSON.stringify(item.prompt),
      JSON.stringify(item['explanation']),
      JSON.stringify(item['hint'] ?? ''),
      JSON.stringify(item['options'] ?? ''),
    ];
    for (const c of citedSections(texts.join(' '))) {
      if (c.word !== word)
        problems.push(
          `${where}: cites a ${c.word}, but a ${file.kind} passage is divided into ${word}s`
        );
      else if (c.n < 1 || c.n > file.paragraphs.length)
        problems.push(
          `${where}: cites ${word} ${c.n}, but the passage has ${file.paragraphs.length}`
        );
    }
  });
  return problems;
}

type PassageDoc = Record<string, unknown> & {
  id: string;
  skillId: string;
  prompt: { text: string };
  passage: Passage;
};

/** Every passage question as a question document, in file then item order. Throws on any invalid file. */
export function loadPassageItems(dir = CONTENT_PASSAGES_DIR, today = new Date()): PassageDoc[] {
  const problems: string[] = [];
  const docs: PassageDoc[] = [];
  const passageAt = new Map<string, string>();
  const idAt = new Map<string, string>();

  for (const path of contentFiles(dir)) {
    const rel = relative(dir, path);
    let file: PassageFile;
    try {
      file = readPassageFile(path);
    } catch (err) {
      problems.push(`${rel}: ${(err as Error).message.replace(`${path}: `, '')}`);
      continue;
    }
    if (!validatePassage(file)) {
      problems.push(
        ...(validatePassage.errors ?? []).map((e) =>
          e.keyword === 'additionalProperties'
            ? `${rel}: ${e.instancePath || 'file'} has unknown field "${(e.params as { additionalProperty: string }).additionalProperty}"`
            : `${rel}: ${e.instancePath || 'file'} ${e.message}`
        )
      );
      continue;
    }
    const expected = [file.subject, file.gradeLevel, `${file.id}.json`].join(sep);
    if (rel !== expected)
      problems.push(`${rel}: should be at ${expected}, from its id, subject and gradeLevel`);
    if (passageAt.has(file.id))
      problems.push(`${rel}: passage id ${file.id} is also used by ${passageAt.get(file.id)}`);
    passageAt.set(file.id, rel);
    problems.push(...passageProblems(file, today).map((p) => `${rel}: ${p}`));

    const active = file.items.filter((i) => (i['status'] ?? 'active') === 'active');
    const passage: Passage = {
      id: file.id,
      title: file.title,
      kind: file.kind,
      paragraphs: file.paragraphs,
      ...(file.headings ? { headings: file.headings } : {}),
      ...(file.attribution ? { attribution: file.attribution } : {}),
      questionCount: active.length,
    };
    file.items.forEach((item, i) => {
      const where = `${rel} item ${i + 1}`;
      for (const p of itemShapeProblems(item as unknown as Parameters<typeof itemShapeProblems>[0]))
        problems.push(`${where}: ${p}`);
      if (idAt.has(item.id))
        problems.push(`${where}: id ${item.id} is also used by ${idAt.get(item.id)}`);
      idAt.set(item.id, where);

      const { provenance: _provenance, allowedCues, status, ...rest } = item;
      if (Array.isArray(allowedCues)) allowedCuesById.set(item.id, allowedCues as AnswerCue[]);
      const order = active.indexOf(item);
      docs.push({
        ...rest,
        skillId: file.skillId,
        subject: file.subject,
        gradeLevel: file.gradeLevel,
        passage,
        ...(order >= 0 ? { passageOrder: order + 1 } : {}),
        status: status ?? 'active',
        calibrationStatus: 'uncalibrated',
        responseCount: 0,
        createdAt: NOW,
        updatedAt: NOW,
        createdBy: 'seed',
      });
    });
  }
  if (problems.length)
    throw new Error(`Invalid passage files in ${dir}:\n  ${problems.join('\n  ')}`);
  return docs;
}
