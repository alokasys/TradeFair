import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { allowedCuesById, formatContentFile, loadContentItems, pinIds, type ContentFile } from './content-items.js';
import { questionId } from './seed-helpers.js';

const made: string[] = [];
afterEach(() => {
  for (const d of made.splice(0)) rmSync(d, { recursive: true, force: true });
});

const item = (id: string, prompt: string, extra: Record<string, unknown> = {}) => ({
  id,
  questionType: 'true_false',
  prompt: { text: prompt },
  options: [
    { id: 'a', content: { text: 'True' }, isCorrect: true },
    { id: 'b', content: { text: 'False' }, isCorrect: false },
  ],
  explanation: { text: 'Plants need light to make food.' },
  difficultyTier: 'easy',
  tags: ['plants'],
  irt: { a: 1, b: -1, c: 0.5 },
  ...extra,
});

function contentDir(files: Array<{ path: string; file: Record<string, unknown> | string }>) {
  const dir = mkdtempSync(join(tmpdir(), 'content-items-'));
  made.push(dir);
  for (const { path, file } of files) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), typeof file === 'string' ? file : JSON.stringify(file));
  }
  return dir;
}
const skillFile = (items: unknown[], over: Record<string, unknown> = {}) => ({ skillId: 'sci-1-plants', subject: 'science', gradeLevel: '1', items, ...over });

describe('loadContentItems', () => {
  it('builds full question documents, taking skill, subject and grade from the file', () => {
    const dir = contentDir([{ path: 'science/1/sci-1-plants.json', file: skillFile([item('q_one', 'Plants need light.')]) }]);
    const [doc] = loadContentItems(dir);
    expect(doc).toMatchObject({
      id: 'q_one', skillId: 'sci-1-plants', subject: 'science', gradeLevel: '1',
      status: 'active', calibrationStatus: 'uncalibrated', responseCount: 0, createdBy: 'seed',
    });
  });

  it('keeps an item status of draft or review, so an unreviewed item is never served', () => {
    const dir = contentDir([{ path: 'science/1/sci-1-plants.json', file: skillFile([item('q_one', 'Plants need light.', { status: 'draft' })]) }]);
    expect(loadContentItems(dir)[0]!['status']).toBe('draft');
  });

  it('keeps provenance in the file only, out of the database document', () => {
    const dir = contentDir([
      { path: 'science/1/sci-1-plants.json', file: skillFile([item('q_one', 'Plants need light.', { provenance: { source: 'hand', reviewedBy: 'T. Rivera', reviewedAt: '2026-10-29' } })]) },
    ]);
    expect(loadContentItems(dir)[0]).not.toHaveProperty('provenance');
  });

  it('records allowedCues for db:verify and keeps them out of the database document', () => {
    const dir = contentDir([{ path: 'science/1/sci-1-plants.json', file: skillFile([item('q_one', 'Plants need light.', { allowedCues: ['longest-correct'] })]) }]);
    expect(loadContentItems(dir)[0]).not.toHaveProperty('allowedCues');
    expect(allowedCuesById.get('q_one')).toEqual(['longest-correct']);
  });

  it('passes the v2 fields through to the document', () => {
    const v2 = { standards: ['NGSS.1-LS1-1'], dok: 2, hint: { text: 'Think about what leaves need.' } };
    const dir = contentDir([{ path: 'science/1/sci-1-plants.json', file: skillFile([item('q_one', 'Plants need light.', v2)]) }]);
    expect(loadContentItems(dir)[0]).toMatchObject(v2);
  });

  it.each([
    ['a misspelled field', item('q_one', 'Plants need light.', { explaination: { text: 'x' } })],
    ['a missing explanation', (({ explanation: _e, ...rest }) => rest)(item('q_one', 'Plants need light.'))],
    ['a DOK out of range', item('q_one', 'Plants need light.', { dok: 7 })],
    ['a standard from no known framework', item('q_one', 'Plants need light.', { standards: ['MADEUP.1'] })],
  ])('rejects %s', (_label, bad) => {
    const dir = contentDir([{ path: 'science/1/sci-1-plants.json', file: skillFile([bad]) }]);
    expect(() => loadContentItems(dir)).toThrow(/sci-1-plants\.json/);
  });

  it('names the misspelled field', () => {
    const dir = contentDir([{ path: 'science/1/sci-1-plants.json', file: skillFile([item('q_one', 'Plants need light.', { explaination: { text: 'x' } })]) }]);
    expect(() => loadContentItems(dir)).toThrow(/unknown field "explaination"/);
  });

  it('names the file when its JSON is broken, and accepts a byte-order mark', () => {
    const broken = contentDir([{ path: 'science/1/sci-1-plants.json', file: '{"skillId": "sci-1-plants",}' }]);
    expect(() => loadContentItems(broken)).toThrow(/sci-1-plants\.json: not valid JSON/);
    const bom = contentDir([{ path: 'science/1/sci-1-plants.json', file: `\uFEFF${JSON.stringify(skillFile([item('q_one', 'Plants need light.')]))}` }]);
    expect(loadContentItems(bom)).toHaveLength(1);
  });

  it('rejects an answer field the question type does not use, since it would reach students', () => {
    const leftover = item('q_one', 'Plants need light.', { answer: { acceptedValues: ['true'], displayAnswer: 'True' } });
    const dir = contentDir([{ path: 'science/1/sci-1-plants.json', file: skillFile([leftover]) }]);
    expect(() => loadContentItems(dir)).toThrow(/has `answer`, which true_false doesn't use/);
  });

  it('rejects a file whose path does not match its skill, subject and grade', () => {
    const dir = contentDir([{ path: 'science/2/sci-1-plants.json', file: skillFile([item('q_one', 'Plants need light.')]) }]);
    expect(() => loadContentItems(dir)).toThrow(/should be at science\/1\/sci-1-plants\.json/);
  });

  it('rejects an id or a prompt used twice, even across skills', () => {
    const otherSkill = (items: unknown[]) => skillFile(items, { skillId: 'sci-1-animals' });
    const sameId = contentDir([
      { path: 'science/1/sci-1-plants.json', file: skillFile([item('q_one', 'Plants need light.')]) },
      { path: 'science/1/sci-1-animals.json', file: otherSkill([item('q_one', 'Animals need food.')]) },
    ]);
    expect(() => loadContentItems(sameId)).toThrow(/id q_one is also used/);
    const samePrompt = contentDir([
      { path: 'science/1/sci-1-plants.json', file: skillFile([item('q_one', 'Living things need water.')]) },
      { path: 'science/1/sci-1-animals.json', file: otherSkill([item('q_two', 'Living things need water.')]) },
    ]);
    expect(() => loadContentItems(samePrompt)).toThrow(/same prompt as/);
  });
});

describe('formatContentFile', () => {
  it('writes valid JSON with one line per option, and reads back unchanged', () => {
    const file = skillFile([item('q_one', 'Plants need light.')]) as unknown as ContentFile;
    const text = formatContentFile(file);
    expect(JSON.parse(text)).toEqual(file);
    expect(text).toContain('        {"id":"a","content":{"text":"True"},"isCorrect":true},\n');
    expect(formatContentFile(JSON.parse(text))).toBe(text);
  });
});

describe('pinIds', () => {
  it('pins the skill-and-prompt id, and never one already in use', () => {
    const file = skillFile([{ prompt: { text: 'Plants need light.' } }, { prompt: { text: 'Seeds need water.' } }]) as unknown as ContentFile;
    const taken = questionId('sci-1-plants', 'Seeds need water.');
    const used = new Set([taken]);
    expect(pinIds(file, used)).toBe(2);
    expect(file.items[0]!.id).toBe(questionId('sci-1-plants', 'Plants need light.'));
    expect(file.items[1]!.id).not.toBe(taken);
    expect(file.items[1]!.id).toMatch(/^q_[0-9a-f]{16}$/);
    expect(Object.keys(file.items[0]!)[0]).toBe('id');
  });

  it('leaves items that already have an id alone', () => {
    const file = skillFile([item('q_kept', 'Plants need light.')]) as unknown as ContentFile;
    expect(pinIds(file, new Set())).toBe(0);
    expect(file.items[0]!.id).toBe('q_kept');
  });
});
