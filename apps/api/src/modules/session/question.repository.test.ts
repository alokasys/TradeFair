import { describe, expect, it, vi } from 'vitest';
import type { Db } from 'mongodb';
import type { Question } from '@cognimesh/shared-types';

import { FAMILIES, familyQuestionId, instantiate } from '../../families/families.js';
import { QuestionRepository } from './question.repository.js';

// toDTO never touches Mongo — a null Db is safe for these tests.
const SECRET = 'a-test-secret-that-is-at-least-32-characters';
const repo = new QuestionRepository(null as unknown as Db, SECRET);

function makeMongo(overrides: { findOne?: unknown; find?: unknown }) {
  const collection = vi.fn().mockReturnValue({
    findOne: overrides.findOne ?? vi.fn(),
    find: overrides.find ?? vi.fn(),
  });
  return { collection } as unknown as Db;
}

describe('QuestionRepository.findById', () => {
  it('returns the question when found', async () => {
    const doc = { id: 'q1', questionType: 'matching' } as unknown as Question;
    const findOne = vi.fn().mockResolvedValue(doc);
    const mongo = makeMongo({ findOne });
    const repo = new QuestionRepository(mongo, SECRET);

    const result = await repo.findById('q1');

    expect(result).toBe(doc);
    expect(mongo.collection).toHaveBeenCalledWith('questions');
    expect(findOne).toHaveBeenCalledWith({ id: 'q1' });
  });

  it('returns null when not found', async () => {
    const findOne = vi.fn().mockResolvedValue(null);
    const repo = new QuestionRepository(makeMongo({ findOne }), SECRET);

    const result = await repo.findById('missing');

    expect(result).toBeNull();
  });

  it('regenerates a runtime-family question from its id without reading MongoDB', async () => {
    const mongo = makeMongo({});
    const family = FAMILIES[0]!;

    const result = await new QuestionRepository(mongo, SECRET).findById(familyQuestionId(family, 7));

    expect(result).toEqual(instantiate(family, 7));
    expect(mongo.collection).not.toHaveBeenCalled();
  });
});

describe('QuestionRepository.findCandidates', () => {
  function makeCursor(docs: unknown[]) {
    const toArray = vi.fn().mockResolvedValue(docs);
    const limit = vi.fn().mockReturnValue({ toArray });
    return { limit };
  }

  it('queries by skillId, active status, and excludes answered ids', async () => {
    const cursor = makeCursor([]);
    const find = vi.fn().mockReturnValue(cursor);
    const mongo = makeMongo({ find });
    const repo = new QuestionRepository(mongo, SECRET);

    await repo.findCandidates('skill-1', ['q1', 'q2']);

    expect(mongo.collection).toHaveBeenCalledWith('questions');
    expect(find).toHaveBeenCalledWith(
      { skillId: 'skill-1', status: 'active', id: { $nin: ['q1', 'q2'] }, 'passage.id': { $exists: false } },
      { projection: { id: 1, irt: 1, difficultyTier: 1, calibrationStatus: 1 } }
    );
    expect(cursor.limit).toHaveBeenCalledWith(20);
  });

  it('uses the provided limit instead of the default', async () => {
    const cursor = makeCursor([]);
    const find = vi.fn().mockReturnValue(cursor);
    const repo = new QuestionRepository(makeMongo({ find }), SECRET);

    await repo.findCandidates('skill-1', [], 5);

    expect(cursor.limit).toHaveBeenCalledWith(5);
  });

  it('maps each document to the candidate shape', async () => {
    const rawDoc = {
      id: 'q1',
      irt: { a: 1, b: 0, c: 0.25 },
      difficultyTier: 'medium',
      calibrationStatus: 'calibrated',
      extraField: 'ignored',
    };
    const cursor = makeCursor([rawDoc]);
    const find = vi.fn().mockReturnValue(cursor);
    const repo = new QuestionRepository(makeMongo({ find }), SECRET);

    const result = await repo.findCandidates('skill-1', []);

    expect(result).toEqual([
      {
        id: 'q1',
        irt: { a: 1, b: 0, c: 0.25 },
        difficultyTier: 'medium',
        calibrationStatus: 'calibrated',
      },
    ]);
  });

  it('adds a fresh question from each of the skill’s runtime families, in the candidate shape', async () => {
    const find = vi.fn().mockReturnValue(makeCursor([]));
    const repo = new QuestionRepository(makeMongo({ find }), SECRET);
    const families = FAMILIES.filter((f) => f.skillId === 'math-3-unknown-factor');

    const result = await repo.findCandidates('math-3-unknown-factor', []);

    expect(result).toHaveLength(families.length);
    for (const [i, c] of result.entries()) {
      expect(Object.keys(c).sort()).toEqual(['calibrationStatus', 'difficultyTier', 'id', 'irt']);
      expect(c.id.startsWith(`f_${families[i]!.id}_`)).toBe(true);
      expect(c.difficultyTier).toBe(families[i]!.difficultyTier);
    }
  });
});

describe('QuestionRepository.passageCandidates', () => {
  const q = (id: string, passage: string, passageOrder: number, b: number, difficultyTier: string, calibrationStatus = 'uncalibrated') => ({
    id, passage: { id: passage }, passageOrder, irt: { a: 1, b, c: 0.25 }, difficultyTier, calibrationStatus,
  });
  // Two passages, stored out of order: "lion" has 3 questions, "moon" 5.
  const DOCS = [
    q('l2', 'lion', 2, 0, 'medium'), q('l1', 'lion', 1, -1, 'easy'), q('l3', 'lion', 3, 1, 'hard'),
    q('m1', 'moon', 1, 0, 'medium'), q('m2', 'moon', 2, 0, 'medium'), q('m3', 'moon', 3, 1, 'hard'),
    q('m4', 'moon', 4, 1, 'hard'), q('m5', 'moon', 5, 0, 'medium'),
  ];
  const repoWith = (docs: unknown[]) => {
    const find = vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue(docs) });
    return { find, repo: new QuestionRepository(makeMongo({ find }), SECRET) };
  };

  it("reads only the skill's active passage questions", async () => {
    const { find, repo } = repoWith([]);
    await repo.passageCandidates('ela-3-reading-literature', [], 20);
    expect(find.mock.calls[0]![0]).toEqual({ skillId: 'ela-3-reading-literature', 'passage.id': { $exists: true }, status: 'active' });
  });

  it('serves the next question, in passage order, of a passage the session has started', async () => {
    const { repo } = repoWith(DOCS);
    expect(await repo.passageCandidates('s', ['l1'], 19)).toEqual({ next: 'l2', starts: [] });
    expect(await repo.passageCandidates('s', ['l1', 'l2'], 18)).toEqual({ next: 'l3', starts: [] });
  });

  it('offers each untouched passage once, as its first question with mean IRT and median tier', async () => {
    const { repo } = repoWith(DOCS);
    const { next, starts } = await repo.passageCandidates('s', [], 20);
    expect(next).toBeNull();
    expect(starts).toEqual([
      { id: 'l1', irt: { a: 1, b: 0, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'uncalibrated' },
      { id: 'm1', irt: { a: 1, b: 0.4, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'uncalibrated' },
    ]);
  });

  it('skips finished passages and any passage longer than the questions left', async () => {
    const { repo } = repoWith(DOCS);
    const { starts } = await repo.passageCandidates('s', ['l1', 'l2', 'l3'], 4);
    expect(starts).toEqual([]);
    const fits = await repo.passageCandidates('s', [], 3);
    expect(fits.starts.map((c) => c.id)).toEqual(['l1']);
  });

  it('calls a passage calibrated only when every question on it is', async () => {
    const { repo } = repoWith([q('a1', 'a', 1, 0, 'easy', 'calibrated'), q('a2', 'a', 2, 0, 'easy', 'calibrated'), q('b1', 'b', 1, 0, 'easy', 'calibrated'), q('b2', 'b', 2, 0, 'easy')]);
    const { starts } = await repo.passageCandidates('s', [], 20);
    expect(starts.map((c) => c.calibrationStatus)).toEqual(['calibrated', 'uncalibrated']);
  });
});

// Bank-shaped fixtures: the same id patterns the seed helpers produce.
const MC = {
  id: 'q_mc',
  questionType: 'multiple_choice',
  prompt: { text: '2 + 2 = ?' },
  options: [
    { id: 'a', content: { text: '3' }, isCorrect: false },
    { id: 'b', content: { text: '4' }, isCorrect: true },
    { id: 'c', content: { text: '5' }, isCorrect: false },
    { id: 'd', content: { text: '6' }, isCorrect: false },
  ],
} as unknown as Question;

const TF = {
  id: 'q_tf',
  questionType: 'true_false',
  options: [
    { id: 'a', content: { text: 'True' }, isCorrect: false },
    { id: 'b', content: { text: 'False' }, isCorrect: true },
  ],
} as unknown as Question;

const MS = {
  id: 'q_ms',
  questionType: 'multi_select',
  minCorrect: 2,
  options: [
    { id: 'a', content: { text: 'Mammal' }, isCorrect: true },
    { id: 'b', content: { text: 'Reptile' }, isCorrect: false },
    { id: 'c', content: { text: 'Bird' }, isCorrect: true },
  ],
} as unknown as Question;

const ORD = {
  id: 'q_ord',
  questionType: 'ordering',
  items: ['first', 'second', 'third', 'fourth'].map((text, i) => ({
    id: String.fromCharCode(97 + i),
    content: { text },
    correctPosition: i,
  })),
} as unknown as Question;

const MATCH = {
  id: 'q_match',
  questionType: 'matching',
  pairs: [
    { leftId: 'l0', leftContent: { text: 'cat' }, rightId: 'r0', rightContent: { text: 'meow' } },
    { leftId: 'l1', leftContent: { text: 'dog' }, rightId: 'r1', rightContent: { text: 'woof' } },
    { leftId: 'l2', leftContent: { text: 'cow' }, rightId: 'r2', rightContent: { text: 'moo' } },
  ],
  // Decoy field sharing a name with fill_blank's stripped field: if the
  // 'fill_blank' branch were ever wrongly taken here, this would vanish.
  answer: 'not actually a fill_blank answer',
} as unknown as Question;

type Choice = { id: string; content: { text: string } };
const dtoOf = (question: Question, sessionId = 'sess-1') =>
  repo.toDTO(question, sessionId) as unknown as Record<string, unknown> & {
    options?: Choice[];
    items?: Choice[];
    leftItems?: Choice[];
    rightItems?: Choice[];
  };
const BANK_IDS = ['a', 'b', 'c', 'd', 'l0', 'l1', 'l2', 'r0', 'r1', 'r2'];
const idsOf = (choices: Choice[] | undefined) => (choices ?? []).map((c) => c.id);
const idFor = (choices: Choice[] | undefined, text: string) => choices!.find((c) => c.content.text === text)!.id;

describe('QuestionRepository.toDTO', () => {
  it('strips isCorrect and replaces bank ids with opaque ones for multiple_choice', () => {
    const dto = dtoOf(MC);

    expect(dto).toMatchObject({ id: 'q_mc', prompt: { text: '2 + 2 = ?' } });
    for (const opt of dto.options!) expect(opt).not.toHaveProperty('isCorrect');
    expect(idsOf(dto.options).some((id) => BANK_IDS.includes(id))).toBe(false);
    expect(dto.options!.map((o) => o.content.text).sort()).toEqual(['3', '4', '5', '6']);
  });

  it("sends a passage question's passage and position, still without the explanation or answer key", () => {
    const passage = { id: 'lion', title: 'The Lion and the Mouse', kind: 'literary' as const, paragraphs: ['A lion slept.'], questionCount: 5 };
    const dto = dtoOf({ ...MC, passage, passageOrder: 2 });
    expect(dto).toMatchObject({ passage, passageOrder: 2 });
    expect(dto).not.toHaveProperty('explanation');
    for (const opt of dto.options!) expect(opt).not.toHaveProperty('isCorrect');
  });

  it('sends choices in masked-id order, not bank order', () => {
    const ids = idsOf(dtoOf(MC).options);
    expect(ids).toEqual([...ids].sort());
  });

  it('gives the same ids within a session and different ids in another session', () => {
    expect(idsOf(dtoOf(MC, 'sess-1').options)).toEqual(idsOf(dtoOf(MC, 'sess-1').options));
    expect(idFor(dtoOf(MC, 'sess-1').options, '4')).not.toBe(idFor(dtoOf(MC, 'sess-2').options, '4'));
  });

  it('keeps true_false in True, False order with opaque ids', () => {
    const dto = dtoOf(TF);
    expect(dto.options!.map((o) => o.content.text)).toEqual(['True', 'False']);
    for (const opt of dto.options!) expect(opt).not.toHaveProperty('isCorrect');
    expect(idsOf(dto.options).some((id) => BANK_IDS.includes(id))).toBe(false);
  });

  it('strips isCorrect from multi_select options', () => {
    for (const opt of dtoOf(MS).options!) expect(opt).not.toHaveProperty('isCorrect');
  });

  it('does not tell the student how many multi_select options are right', () => {
    expect(dtoOf(MS)).not.toHaveProperty('minCorrect');
  });

  it('strips correctPosition from ordering items and hides the order in the ids', () => {
    const dto = dtoOf(ORD);
    for (const item of dto.items!) expect(item).not.toHaveProperty('correctPosition');
    expect(idsOf(dto.items).some((id) => BANK_IDS.includes(id))).toBe(false);
    expect(idsOf(dto.items)).toEqual([...idsOf(dto.items)].sort());
  });

  it('strips the answer field from fill_blank questions', () => {
    const question = {
      id: 'q3',
      questionType: 'fill_blank',
      prompt: { text: 'The capital of France is ___' },
      answer: { acceptedValues: ['Paris'], displayAnswer: 'Paris' },
    } as unknown as Question;

    expect(dtoOf(question)).not.toHaveProperty('answer');
  });

  it('sends matching sides separately, with no pairs and no bank ids anywhere', () => {
    const dto = dtoOf(MATCH);

    expect(dto).not.toHaveProperty('pairs');
    expect(dto['answer']).toBe('not actually a fill_blank answer');
    expect(dto.leftItems!.map((c) => c.content.text).sort()).toEqual(['cat', 'cow', 'dog']);
    expect(dto.rightItems!.map((c) => c.content.text).sort()).toEqual(['meow', 'moo', 'woof']);
    const json = JSON.stringify(dto);
    for (const id of ['l0', 'l1', 'l2', 'r0', 'r1', 'r2']) expect(json).not.toContain(`"${id}"`);
  });

  it('never sends the explanation, which often states the answer', () => {
    const withExplanation = (q: Question) => ({ ...q, explanation: { text: '2 + 2 = 4.' } }) as unknown as Question;
    for (const question of [MC, TF, MS, ORD, MATCH]) {
      expect(dtoOf(withExplanation(question))).not.toHaveProperty('explanation');
    }
  });
});

describe('QuestionRepository.unmaskAnswer', () => {
  it('maps a multiple_choice answer back to its bank id', () => {
    const masked = idFor(dtoOf(MC).options, '4');
    expect(repo.unmaskAnswer(MC, 'sess-1', masked)).toBe('b');
  });

  it('maps an ordering answer back in the order the student chose', () => {
    const dto = dtoOf(ORD);
    const chosen = ['second', 'first', 'fourth', 'third'].map((t) => idFor(dto.items, t));
    expect(repo.unmaskAnswer(ORD, 'sess-1', chosen)).toEqual(['b', 'a', 'd', 'c']);
  });

  it('maps both sides of each matching pair', () => {
    const dto = dtoOf(MATCH);
    const pair = `${idFor(dto.leftItems, 'dog')}:${idFor(dto.rightItems, 'woof')}`;
    expect(repo.unmaskAnswer(MATCH, 'sess-1', [pair])).toEqual(['l1:r1']);
  });

  it('refuses raw bank ids, so knowing the bank scheme earns nothing', () => {
    expect(repo.unmaskAnswer(MC, 'sess-1', 'b')).toBe('');
    expect(repo.unmaskAnswer(ORD, 'sess-1', ['a', 'b', 'c', 'd'])).toEqual(['', '', '', '']);
    expect(repo.unmaskAnswer(MATCH, 'sess-1', ['l0:r0'])).toEqual([':']);
  });

  it("refuses ids issued to another session", () => {
    const fromOtherSession = idFor(dtoOf(MC, 'sess-2').options, '4');
    expect(repo.unmaskAnswer(MC, 'sess-1', fromOtherSession)).toBe('');
  });

  it('passes fill_blank text through untouched', () => {
    const question = { id: 'q3', questionType: 'fill_blank' } as unknown as Question;
    expect(repo.unmaskAnswer(question, 'sess-1', 'Paris')).toBe('Paris');
  });
});
