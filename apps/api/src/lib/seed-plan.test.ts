import { describe, expect, it } from 'vitest';
import { questionId, mc, fb } from './seed-helpers.js';
import { contentHash, planSeed, type SeedDoc as Doc } from './seed-plan.js';
const NOW = '2026-10-29T00:00:00.000Z';

const q = (prompt: string, explanation = 'Because.', b?: number) =>
  mc('math-1-add', 'math', '1', prompt, ['1', '2', '3', '4'], 1, explanation, 'easy', ['addition'], b) as unknown as Doc;
// A stored copy as MongoDB returns it: with _id, and fields in another order.
const stored = (d: Doc, extra: Record<string, unknown> = {}): Doc =>
  Object.fromEntries(Object.entries({ ...d, _id: 'oid', ...extra }).reverse()) as Doc;

const replacementOf = (op: Record<string, unknown>) => (op['replaceOne'] as { replacement: Doc }).replacement;

describe('questionId', () => {
  it('is the same for the same skill and prompt, every time', () => {
    expect(questionId('math-1-add', '1 + 1 = ?')).toBe(questionId('math-1-add', '1 + 1 = ?'));
    expect(questionId('math-1-add', '1 + 1 = ?')).toMatch(/^q_[0-9a-f]{16}$/);
  });

  it('differs by skill and by prompt', () => {
    expect(questionId('math-1-add', '1 + 1 = ?')).not.toBe(questionId('math-2-add', '1 + 1 = ?'));
    expect(questionId('math-1-add', '1 + 1 = ?')).not.toBe(questionId('math-1-add', '1 + 2 = ?'));
  });

  it('is what the helpers stamp on a question', () => {
    expect(q('1 + 1 = ?').id).toBe(questionId('math-1-add', '1 + 1 = ?'));
  });
});

describe('contentHash', () => {
  it('matches a stored copy whatever its field order, _id or calibration state', () => {
    const a = q('1 + 1 = ?');
    expect(contentHash(stored(a, { updatedAt: 'later', responseCount: 40, calibrationStatus: 'calibrated', irt: { a: 1.3, b: 0.2, c: 0.2 } }))).toBe(contentHash(a));
  });

  it('changes when what students see changes', () => {
    expect(contentHash(q('1 + 1 = ?', 'One and one make two.'))).not.toBe(contentHash(q('1 + 1 = ?')));
  });
});

describe('planSeed', () => {
  it('inserts everything into an empty collection', () => {
    const plan = planSeed([], [q('1 + 1 = ?'), q('1 + 2 = ?')], NOW);
    expect([plan.inserted, plan.replaced, plan.unchanged, plan.archived]).toEqual([2, 0, 0, 0]);
  });

  it('does nothing on a rerun with the same content', () => {
    const qs = [q('1 + 1 = ?'), q('1 + 2 = ?')];
    const plan = planSeed(qs.map((d) => stored(d)), qs, NOW);
    expect(plan).toEqual({ inserted: 0, replaced: 0, unchanged: 2, archived: 0, ops: [] });
  });

  it('replaces an edited question whole, keeping its id and insert-only fields', () => {
    const before = stored(q('1 + 1 = ?'), { createdAt: 'first-seed', responseCount: 7 });
    const plan = planSeed([before], [q('1 + 1 = ?', 'One and one make two.')], NOW);
    const r = replacementOf(plan.ops[0]!);
    expect(plan.replaced).toBe(1);
    expect(r).toMatchObject({ id: before.id, createdAt: 'first-seed', responseCount: 7, updatedAt: NOW, explanation: { text: 'One and one make two.' } });
  });

  it('drops fields the new version no longer has, so an old answer key cannot leak', () => {
    const asFillBlank = stored(fb('math-1-add', 'math', '1', '1 + 1 = ?', ['2'], '2', 'Because.', 'easy', ['addition']) as unknown as Doc);
    const asMultipleChoice = q('1 + 1 = ?');
    expect(asMultipleChoice.id).toBe(asFillBlank.id);
    const r = replacementOf(planSeed([asFillBlank], [asMultipleChoice], NOW).ops[0]!);
    expect(r).not.toHaveProperty('answer');
    expect(r['questionType']).toBe('multiple_choice');
  });

  it('applies an authored difficulty change while the item is uncalibrated', () => {
    const plan = planSeed([stored(q('1 + 1 = ?', 'Because.', -1.2))], [q('1 + 1 = ?', 'Because.', -0.5)], NOW);
    expect(plan.replaced).toBe(1);
    expect((replacementOf(plan.ops[0]!)['irt'] as { b: number }).b).toBe(-0.5);
  });

  it('keeps calibrated IRT parameters through a reseed', () => {
    const calibrated = { a: 1.4, b: 0.3, c: 0.18 };
    const s = stored(q('1 + 1 = ?', 'Because.', -1.2), { calibrationStatus: 'calibrated', irt: calibrated });
    expect(planSeed([s], [q('1 + 1 = ?', 'Because.', -0.5)], NOW).unchanged).toBe(1);
    const edited = planSeed([s], [q('1 + 1 = ?', 'New explanation.', -0.5)], NOW);
    expect(replacementOf(edited.ops[0]!)).toMatchObject({ irt: calibrated, calibrationStatus: 'calibrated' });
  });

  it('treats "calibrating" as not yet calibrated, so an authored difficulty still applies', () => {
    const s = stored(q('1 + 1 = ?', 'Because.', -1.0), { calibrationStatus: 'calibrating' });
    const plan = planSeed([s], [q('1 + 1 = ?', 'Because.', 0.5)], NOW);
    expect((replacementOf(plan.ops[0]!)['irt'] as { b: number }).b).toBe(0.5);
  });

  it('resets calibration when a calibrated item\'s answer key changes, since it is a different item now', () => {
    const s = stored(q('1 + 1 = ?'), { calibrationStatus: 'calibrated', irt: { a: 1.4, b: 0.3, c: 0.18 }, responseCount: 300 });
    const newKey = mc('math-1-add', 'math', '1', '1 + 1 = ?', ['1', '2', '3', '4'], 2, 'Because.', 'easy', ['addition']) as unknown as Doc;
    const r = replacementOf(planSeed([s], [newKey], NOW).ops[0]!);
    expect(r).toMatchObject({ calibrationStatus: 'uncalibrated', responseCount: 0 });
    expect((r['irt'] as { b: number }).b).toBe(-1.0);
  });

  it("resets calibration when a calibrated question's passage changes, since it is answered from the passage", () => {
    const passage = { id: 'lion', title: 'The Lion and the Mouse', kind: 'literary', paragraphs: ['A lion slept.'], questionCount: 4 };
    const s = stored({ ...q('Who woke the Lion?'), passage }, { calibrationStatus: 'calibrated', irt: { a: 1.4, b: 0.3, c: 0.18 }, responseCount: 300 });
    const edited = { ...q('Who woke the Lion?'), passage: { ...passage, paragraphs: ['A lion slept in the forest.'] } };
    expect(replacementOf(planSeed([s], [edited], NOW).ops[0]!)).toMatchObject({ calibrationStatus: 'uncalibrated', responseCount: 0 });
  });

  it('lets the bank decide status: a file-level draft or review pulls the item, and active restores it', () => {
    const live = stored(q('1 + 1 = ?'));
    const pulled = { ...q('1 + 1 = ?'), status: 'review' };
    expect(replacementOf(planSeed([live], [pulled], NOW).ops[0]!)['status']).toBe('review');
    const draft = stored(q('1 + 1 = ?'), { status: 'draft' });
    expect(replacementOf(planSeed([draft], [q('1 + 1 = ?')], NOW).ops[0]!)['status']).toBe('active');
  });

  it('archives questions that left the bank instead of deleting them, once', () => {
    const kept = q('1 + 1 = ?');
    const gone = stored(q('1 + 9 = ?'));
    const plan = planSeed([stored(kept), gone], [kept], NOW);
    expect(plan.archived).toBe(1);
    expect(plan.ops).toEqual([{ updateMany: { filter: { id: { $in: [gone.id] } }, update: { $set: { status: 'archived', updatedAt: NOW } } } }]);
    expect(planSeed([stored(kept), { ...gone, status: 'archived' }], [kept], NOW).archived).toBe(0);
  });

  it('reactivates an archived question that comes back', () => {
    const back = q('1 + 1 = ?');
    const plan = planSeed([stored(back, { status: 'archived' })], [back], NOW);
    expect(replacementOf(plan.ops[0]!)['status']).toBe('active');
  });

  it('orders inserts and replacements before archiving', () => {
    const plan = planSeed([stored(q('1 + 9 = ?')), stored(q('1 + 1 = ?'))], [q('1 + 1 = ?', 'Edited.'), q('1 + 2 = ?')], NOW);
    expect(plan.ops.map((o) => Object.keys(o)[0])).toEqual(['insertOne', 'replaceOne', 'updateMany']);
  });

  it('refuses a bank with two questions sharing an id', () => {
    expect(() => planSeed([], [q('1 + 1 = ?'), q('1 + 1 = ?')], NOW)).toThrow(/Duplicate question id/);
  });
});
