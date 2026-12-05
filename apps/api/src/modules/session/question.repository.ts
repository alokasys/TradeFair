import { createHmac } from 'node:crypto';
import type { Db } from 'mongodb';
import type { Question, QuestionDTO } from '@cognimesh/shared-types';
import { familyCandidates, familyQuestion, isFamilyQuestionId } from '../../families/families.js';

type Candidate = {
  id: string;
  irt: { a: number; b: number; c: number };
  difficultyTier: string;
  calibrationStatus: string;
};

const TIERS = ['easy', 'medium', 'hard'];

function passageCandidate(questions: Candidate[]): Candidate {
  const mean = (k: 'a' | 'b' | 'c') => questions.reduce((sum, q) => sum + q.irt[k], 0) / questions.length;
  const tiers = questions.map((q) => TIERS.indexOf(q.difficultyTier)).sort((x, y) => x - y);
  return {
    id: questions[0]!.id,
    irt: { a: mean('a'), b: mean('b'), c: mean('c') },
    difficultyTier: TIERS[tiers[Math.floor(tiers.length / 2)]!] ?? 'medium',
    calibrationStatus: questions.every((q) => q.calibrationStatus === 'calibrated') ? 'calibrated' : 'uncalibrated',
  };
}

/**
 * Question repository — reads from MongoDB question bank.
 * Never exposes `isCorrect` or correct answers to clients directly;
 * use `toDTO()` before sending to the client.
 */
export class QuestionRepository {
  private readonly choiceIdKey: Buffer;

  constructor(
    private readonly mongo: Db,
    choiceIdSecret: string
  ) {
    this.choiceIdKey = createHmac('sha256', choiceIdSecret).update('cognimesh:choice-ids:v1').digest();
  }

  async findById(questionId: string): Promise<Question | null> {
    if (isFamilyQuestionId(questionId)) return familyQuestion(questionId);
    // Questions use string IDs, not ObjectIds
    const doc = await this.mongo.collection<Question>('questions').findOne({ id: questionId });
    return doc ?? null;
  }

  /**
   * Returns candidate questions for a skill, excluding already-answered ones:
   * up to `limit` stored questions, plus a fresh one from each of the skill's
   * runtime families. Used by the adaptive engine to select the next question.
   * Passage questions are left out; `passageCandidates` serves them.
   */
  async findCandidates(skillId: string, excludeIds: string[], limit = 20): Promise<Candidate[]> {
    const cursor = this.mongo
      .collection('questions')
      .find(
        {
          skillId,
          status: 'active',
          id: { $nin: excludeIds },
          'passage.id': { $exists: false },
        },
        {
          projection: { id: 1, irt: 1, difficultyTier: 1, calibrationStatus: 1 },
        }
      )
      .limit(limit);

    const docs = await cursor.toArray();
    const stored = docs.map((d) => ({
      id: d['id'] as string,
      irt: d['irt'] as { a: number; b: number; c: number },
      difficultyTier: d['difficultyTier'] as string,
      calibrationStatus: d['calibrationStatus'] as string,
    }));
    const generated = familyCandidates(skillId, excludeIds).map(({ id, irt, difficultyTier, calibrationStatus }) => ({
      id,
      irt,
      difficultyTier,
      calibrationStatus,
    }));
    return [...stored, ...generated];
  }

  /**
   * A reading passage's questions are served together, in order. If the
   * session is partway through a passage, `next` is its next question.
   * Otherwise `starts` has one candidate per passage the session could begin:
   * not yet touched, and with no more questions than `slotsLeft`, so the
   * 20-question limit never cuts a passage off. A candidate stands
   * for its whole passage: the first question's id, with the mean IRT and
   * median tier of the passage's questions.
   */
  async passageCandidates(skillId: string, excludeIds: string[], slotsLeft: number): Promise<{ next: string | null; starts: Candidate[] }> {
    const docs = await this.mongo
      .collection('questions')
      .find(
        { skillId, 'passage.id': { $exists: true }, status: 'active' },
        { projection: { id: 1, irt: 1, difficultyTier: 1, calibrationStatus: 1, 'passage.id': 1, passageOrder: 1 } }
      )
      .toArray();
    const excluded = new Set(excludeIds);
    const byPassage = new Map<string, Array<Candidate & { passageOrder: number }>>();
    for (const d of docs) {
      const passageId = (d['passage'] as { id: string }).id;
      const list = byPassage.get(passageId) ?? [];
      list.push({
        id: d['id'] as string,
        irt: d['irt'] as Candidate['irt'],
        difficultyTier: d['difficultyTier'] as string,
        calibrationStatus: d['calibrationStatus'] as string,
        passageOrder: d['passageOrder'] as number,
      });
      byPassage.set(passageId, list);
    }

    const starts: Candidate[] = [];
    for (const questions of byPassage.values()) {
      questions.sort((x, y) => x.passageOrder - y.passageOrder);
      const left = questions.filter((q) => !excluded.has(q.id));
      if (left.length === 0) continue;
      if (left.length < questions.length) return { next: left[0]!.id, starts: [] };
      if (left.length <= slotsLeft) starts.push(passageCandidate(left));
    }
    return { next: null, starts };
  }

  /**
   * Strips correct-answer information before the question is sent to the client.
   * This must be called for every question returned from an API endpoint.
   *
   * Stripping the answer fields isn't enough on its own: bank ids follow the
   * answer ('a','b','c' in ordering order; 'l0' pairs with 'r0'). So every
   * choice gets an id that is opaque and different in every session, and
   * choices are sent in that id's order, which also shuffles them. The
   * explanation often states the answer, so it's sent only after answering.
   * A multi-select's minCorrect would tell the student how many to pick.
   */
  toDTO(question: Question, sessionId: string): QuestionDTO {
    const mask = (id: string) => this.maskChoiceId(sessionId, question.id, id);
    const shuffled = <T extends { id: string }>(xs: T[]) => [...xs].sort((x, y) => (x.id < y.id ? -1 : 1));

    switch (question.questionType) {
      case 'multiple_choice': {
        const { options, explanation: _explanation, ...rest } = question;
        return { ...rest, options: shuffled(options.map(({ isCorrect: _, id, ...opt }) => ({ ...opt, id: mask(id) }))) };
      }
      case 'multi_select': {
        const { options, explanation: _explanation, minCorrect: _minCorrect, ...rest } = question;
        return { ...rest, options: shuffled(options.map(({ isCorrect: _, id, ...opt }) => ({ ...opt, id: mask(id) }))) };
      }
      case 'true_false': {
        // Kept in bank order so True always comes first.
        const { options, explanation: _explanation, ...rest } = question;
        return { ...rest, options: options.map(({ isCorrect: _, id, ...opt }) => ({ ...opt, id: mask(id) })) };
      }
      case 'ordering': {
        const { items, explanation: _explanation, ...rest } = question;
        return { ...rest, items: shuffled(items.map(({ correctPosition: _, id, ...item }) => ({ ...item, id: mask(id) }))) };
      }
      case 'fill_blank': {
        const { answer: _, explanation: _explanation, ...rest } = question;
        return rest;
      }
      case 'matching': {
        const { pairs, explanation: _explanation, ...rest } = question;
        return {
          ...rest,
          leftItems: shuffled(pairs.map((p) => ({ id: mask(p.leftId), content: p.leftContent }))),
          rightItems: shuffled(pairs.map((p) => ({ id: mask(p.rightId), content: p.rightContent }))),
        };
      }
    }
  }

  /**
   * Maps the ids a client sends back to the bank's own ids, for grading.
   * Ids this session never issued (including raw bank ids) map to '' and
   * are graded wrong.
   */
  unmaskAnswer(question: Question, sessionId: string, answer: string | string[]): string | string[] {
    if (question.questionType === 'fill_blank') return answer;

    const bankIds = new Map(this.choiceIds(question).map((id) => [this.maskChoiceId(sessionId, question.id, id), id]));
    const unmask = (id: string) => bankIds.get(id) ?? '';
    const unmaskPart =
      question.questionType === 'matching' ? (pair: string) => pair.split(':').map(unmask).join(':') : unmask;
    return Array.isArray(answer) ? answer.map(unmaskPart) : unmaskPart(answer);
  }

  private choiceIds(question: Question): string[] {
    switch (question.questionType) {
      case 'multiple_choice':
      case 'true_false':
      case 'multi_select':
        return question.options.map((o) => o.id);
      case 'ordering':
        return question.items.map((i) => i.id);
      case 'matching':
        return question.pairs.flatMap((p) => [p.leftId, p.rightId]);
      case 'fill_blank':
        return [];
    }
  }

  private maskChoiceId(sessionId: string, questionId: string, bankId: string): string {
    const mac = createHmac('sha256', this.choiceIdKey).update(`${sessionId}\0${questionId}\0${bankId}`);
    return `c${mac.digest('base64url').slice(0, 12)}`;
  }
}
