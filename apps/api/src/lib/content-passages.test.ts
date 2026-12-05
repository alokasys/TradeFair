import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { pinIds } from './content-items.js';
import {
  citedSections,
  formatPassageFile,
  lastPublicDomainYear,
  loadPassageItems,
  type PassageFile,
} from './content-passages.js';

const made: string[] = [];
afterEach(() => {
  for (const d of made.splice(0)) rmSync(d, { recursive: true, force: true });
});

const TODAY = new Date('2026-12-02T00:00:00Z');

const item = (id: string, prompt: string, extra: Record<string, unknown> = {}) => ({
  id,
  questionType: 'multiple_choice',
  prompt: { text: prompt },
  options: [
    { id: 'a', content: { text: 'The mouse' }, isCorrect: true },
    { id: 'b', content: { text: 'The lion' }, isCorrect: false },
    { id: 'c', content: { text: 'The hunters' }, isCorrect: false },
    { id: 'd', content: { text: 'The net' }, isCorrect: false },
  ],
  explanation: { text: 'Paragraph 2 says the mouse gnawed the ropes.' },
  difficultyTier: 'medium',
  tags: ['reading-literature'],
  irt: { a: 1, b: 0, c: 0.25 },
  standards: ['CCSS.ELA-LITERACY.RL.3.1'],
  dok: 2,
  ...extra,
});

const fiveItems = (passage = 'lion') =>
  [1, 2, 3, 4, 5].map((n) => item(`q_${passage}${n}`, `Question ${n}: who freed the lion?`));

const passageFile = (over: Record<string, unknown> = {}): PassageFile =>
  ({
    id: 'lion-and-mouse',
    skillId: 'ela-3-reading-literature',
    subject: 'ela',
    gradeLevel: '3',
    title: 'The Lion and the Mouse',
    kind: 'literary',
    attribution: 'A fable by Aesop, retold by Joseph Jacobs (1894)',
    source: {
      type: 'public-domain',
      author: 'Aesop',
      work: 'The Fables of Aesop, retold by Joseph Jacobs',
      published: 1894,
      url: 'https://www.gutenberg.org/ebooks/11339',
    },
    paragraphs: [
      'A lion was asleep when a mouse ran over him.',
      'Later the mouse gnawed the ropes and set the lion free.',
    ],
    items: fiveItems(),
    ...over,
  }) as unknown as PassageFile;

function passagesDir(files: Array<{ path: string; file: PassageFile | string }>) {
  const dir = mkdtempSync(join(tmpdir(), 'content-passages-'));
  made.push(dir);
  for (const { path, file } of files) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), typeof file === 'string' ? file : JSON.stringify(file));
  }
  return dir;
}
const load = (file: PassageFile, path = 'ela/3/lion-and-mouse.json') =>
  loadPassageItems(passagesDir([{ path, file }]), TODAY);
const problemsOf = (file: PassageFile, path?: string) => {
  try {
    load(file, path);
    return '';
  } catch (err) {
    return (err as Error).message;
  }
};

describe('loadPassageItems', () => {
  it('gives every question a copy of its passage and its position among the active questions', () => {
    const items = fiveItems();
    items.splice(1, 0, item('q_draft', 'A draft question about the lion?', { status: 'draft' }));
    const docs = load(passageFile({ items }));

    expect(docs).toHaveLength(6);
    expect(docs[0]).toMatchObject({
      id: 'q_lion1',
      skillId: 'ela-3-reading-literature',
      subject: 'ela',
      gradeLevel: '3',
      status: 'active',
      createdBy: 'seed',
      passage: {
        id: 'lion-and-mouse',
        title: 'The Lion and the Mouse',
        kind: 'literary',
        questionCount: 5,
        attribution: 'A fable by Aesop, retold by Joseph Jacobs (1894)',
        paragraphs: [
          'A lion was asleep when a mouse ran over him.',
          'Later the mouse gnawed the ropes and set the lion free.',
        ],
      },
    });
    expect(docs.map((d) => d['passageOrder'])).toEqual([1, undefined, 2, 3, 4, 5]);
    expect(docs[1]!['status']).toBe('draft');
    expect(docs[0]).not.toHaveProperty('source');
  });

  it('allows the same prompt on two passages, but not twice on one', () => {
    const dir = passagesDir([
      { path: 'ela/3/lion-and-mouse.json', file: passageFile() },
      {
        path: 'ela/3/fox-and-grapes.json',
        file: passageFile({ id: 'fox-and-grapes', items: fiveItems('fox') }),
      },
    ]);
    expect(loadPassageItems(dir, TODAY)).toHaveLength(10);

    const items = fiveItems();
    items[4] = item('q_lion5', items[0]!.prompt.text);
    expect(problemsOf(passageFile({ items }))).toContain(
      'item 5: same prompt as an earlier question on this passage'
    );
  });

  it('needs 4 to 6 active questions, at least half of them DOK 2 or above', () => {
    expect(problemsOf(passageFile({ items: fiveItems().slice(0, 3) }))).toContain(
      'has 3 active questions; a passage needs 4 to 6'
    );
    const shallow = fiveItems().map((i, n) => (n < 3 ? { ...i, dok: 1 } : i));
    expect(problemsOf(passageFile({ items: shallow }))).toContain(
      'only 2 of 5 active questions are DOK 2 or above'
    );
    expect(
      problemsOf(passageFile({ items: fiveItems().map((i) => ({ ...i, status: 'draft' })) }))
    ).toBe('');
  });

  it('accepts a public-domain text only if it was published long enough ago, and requires its attribution', () => {
    const cutoff = lastPublicDomainYear(TODAY);
    expect(cutoff).toBe(1930);
    const source = (published: number) => ({
      type: 'public-domain',
      author: 'A. A. Milne',
      work: 'A book',
      published,
      url: 'https://www.gutenberg.org/ebooks/1',
    });
    expect(problemsOf(passageFile({ source: source(1930) } as never))).toBe('');
    expect(problemsOf(passageFile({ source: source(1931) } as never))).toContain(
      "published 1931, after 1930, so it isn't public domain in the US yet"
    );
    expect(problemsOf(passageFile({ attribution: undefined }))).toContain(
      'a public-domain passage needs an attribution'
    );
    expect(
      problemsOf(
        passageFile({
          attribution: undefined,
          source: { type: 'original', author: 'mindmesh-ca', aiAssisted: true },
        } as never)
      )
    ).toBe('');
  });

  it("checks each question's standards against the passage's strand and grade", () => {
    const items = fiveItems();
    items[0] = { ...items[0]!, standards: ['CCSS.ELA-LITERACY.RI.3.1'] };
    items[1] = { ...items[1]!, standards: ['CCSS.ELA-LITERACY.RL.4.2'] };
    const { standards: _s, ...noStandards } = items[2]!;
    items[2] = noStandards as never;
    const message = problemsOf(passageFile({ items }));
    expect(message).toContain("item 1: CCSS.ELA-LITERACY.RI.3.1 isn't a RL.3 standard");
    expect(message).toContain("item 2: CCSS.ELA-LITERACY.RL.4.2 isn't a RL.3 standard");
    expect(message).toContain('item 3: needs its standards');
  });

  it('checks that every paragraph or stanza a question cites exists, by the right name', () => {
    const items = fiveItems();
    items[0] = { ...items[0]!, explanation: { text: 'Paragraph 3 says so.' } };
    expect(problemsOf(passageFile({ items }))).toContain(
      'item 1: cites paragraph 3, but the passage has 2'
    );

    const poem = passageFile({ kind: 'poem', items: fiveItems() });
    expect(problemsOf(poem)).toContain(
      'cites a paragraph, but a poem passage is divided into stanzas'
    );
  });

  it('checks the file path and that passage ids are unique', () => {
    expect(problemsOf(passageFile(), 'ela/4/lion-and-mouse.json')).toContain(
      'should be at ela/3/lion-and-mouse.json'
    );
    const dir = passagesDir([
      { path: 'ela/3/lion-and-mouse.json', file: passageFile() },
      { path: 'ela/3/other.json', file: passageFile({ items: fiveItems('other') }) },
    ]);
    expect(() => loadPassageItems(dir, TODAY)).toThrow(
      'passage id lion-and-mouse is also used by ela/3/lion-and-mouse.json'
    );
  });

  it('rejects unknown fields, naming them', () => {
    expect(problemsOf(passageFile({ lexile: 600 } as never))).toContain(
      'file has unknown field "lexile"'
    );
  });
});

describe('citedSections', () => {
  it('finds single numbers, lists and ranges', () => {
    expect(
      citedSections('Paragraph 3 says so, and paragraphs 1 and 5 agree. See stanzas 2–4.')
    ).toEqual([
      { word: 'paragraph', n: 3 },
      { word: 'paragraph', n: 1 },
      { word: 'paragraph', n: 5 },
      { word: 'stanza', n: 2 },
      { word: 'stanza', n: 3 },
      { word: 'stanza', n: 4 },
    ]);
    expect(citedSections('No citation here.')).toEqual([]);
  });
});

describe('formatPassageFile', () => {
  it('writes one line per paragraph and keeps the file loadable', () => {
    const file = passageFile();
    const text = formatPassageFile(file);
    expect(text).toContain(
      '  "paragraphs": [\n    "A lion was asleep when a mouse ran over him.",\n'
    );
    expect(JSON.parse(text)).toEqual(file);
  });
});

describe('pinIds for passages', () => {
  it('gives the same prompt different ids on different passages', () => {
    const a = {
      skillId: 'ela-3-reading-literature',
      items: [{ prompt: { text: 'What is the lesson?' } }],
    } as never;
    const b = {
      skillId: 'ela-3-reading-literature',
      items: [{ prompt: { text: 'What is the lesson?' } }],
    } as never;
    pinIds(a, new Set(), 'lion-and-mouse');
    pinIds(b, new Set(), 'fox-and-grapes');
    expect((a as { items: Array<{ id: string }> }).items[0]!.id).not.toBe(
      (b as { items: Array<{ id: string }> }).items[0]!.id
    );
  });
});
