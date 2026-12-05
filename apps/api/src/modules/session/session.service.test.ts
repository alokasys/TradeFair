import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

import { SessionService } from './session.service.js';
import type { SessionRepository } from './session.repository.js';
import type { QuestionRepository } from './question.repository.js';
import type { CurriculumRepository } from '../curriculum/curriculum.repository.js';
import type { AdaptiveEngineClient } from './adaptive.client.js';
import type { GamificationService } from '../gamification/gamification.service.js';
import { logger } from '../../lib/logger.js';

const QUESTION = {
  id: 'q1',
  status: 'active',
  questionType: 'multiple_choice',
  skillId: 'skill1',
  subject: 'math',
  gradeLevel: '2',
  difficultyTier: 'medium',
  irt: { a: 1, b: 0, c: 0.25 },
  explanation: { text: 'because math' },
  options: [
    { id: 'a', text: '3', isCorrect: false },
    { id: 'b', text: '4', isCorrect: true },
  ],
};

const TRUE_FALSE_QUESTION = {
  id: 'q-tf',
  questionType: 'true_false',
  skillId: 'skill1',
  subject: 'math',
  gradeLevel: '2',
  difficultyTier: 'medium',
  irt: { a: 1, b: 0, c: 0.5 },
  explanation: { text: 'tf explanation' },
  options: [
    { id: 't', text: 'True', isCorrect: true },
    { id: 'f', text: 'False', isCorrect: false },
  ],
};

const FILL_BLANK_QUESTION = {
  id: 'q-fb',
  questionType: 'fill_blank',
  skillId: 'skill1',
  subject: 'math',
  gradeLevel: '2',
  difficultyTier: 'easy',
  irt: { a: 1, b: -1, c: 0 },
  explanation: { text: 'fb explanation' },
  answer: { acceptedValues: ['Paris', 'paris city'], displayAnswer: 'Paris' },
};

const ORDERING_QUESTION = {
  id: 'q-ord',
  questionType: 'ordering',
  skillId: 'skill1',
  subject: 'math',
  gradeLevel: '2',
  difficultyTier: 'medium',
  irt: { a: 1, b: 0, c: 0 },
  explanation: { text: 'ord explanation' },
  items: [
    { id: 'i1', correctPosition: 0 },
    { id: 'i2', correctPosition: 1 },
    { id: 'i3', correctPosition: 2 },
  ],
};

const MULTI_SELECT_QUESTION = {
  id: 'q-ms',
  questionType: 'multi_select',
  skillId: 'skill1',
  subject: 'math',
  gradeLevel: '2',
  difficultyTier: 'medium',
  irt: { a: 1, b: 0, c: 0 },
  explanation: { text: 'ms explanation' },
  minCorrect: 2,
  options: [
    { id: 'a', text: 'A', isCorrect: true },
    { id: 'b', text: 'B', isCorrect: true },
    { id: 'c', text: 'C', isCorrect: false },
  ],
};

const MATCHING_QUESTION = {
  id: 'q-match',
  questionType: 'matching',
  skillId: 'skill1',
  subject: 'math',
  gradeLevel: '2',
  difficultyTier: 'medium',
  irt: { a: 1, b: 0, c: 0 },
  explanation: { text: 'match explanation' },
  pairs: [
    { leftId: 'l1', rightId: 'r1' },
    { leftId: 'l2', rightId: 'r2' },
  ],
};

const UNHANDLED_QUESTION = {
  id: 'q-essay',
  questionType: 'essay',
  skillId: 'skill1',
  subject: 'math',
  gradeLevel: '2',
  difficultyTier: 'medium',
  irt: { a: 1, b: 0, c: 0 },
  explanation: { text: 'essay explanation' },
};

const SKILL = {
  id: 'skill1',
  subject: 'math',
  gradeLevel: '2',
  name: 'Addition within 20',
  description: 'desc',
  ccssStandards: [],
  prerequisiteSkillIds: [],
  positionInTree: 1,
  estimatedMinutes: 10,
  isActive: true,
};

const MASTERY = {
  studentId: 'student1',
  skillId: 'skill1',
  meshScore: 40,
  thetaEstimate: 0.75,
  totalAttempts: 500,
  totalCorrect: 470,
};

type Candidate = {
  id: string;
  irt: { a: number; b: number; c: number };
  difficultyTier: string;
  calibrationStatus: string;
};

function makeDeps(
  overrides: {
    session?: Partial<Record<string, unknown>> | null;
    previousResponseCount?: number;
    question?: Record<string, unknown> | null;
    skill?: Record<string, unknown> | null;
    existingActiveSession?: Partial<Record<string, unknown>> | null;
    mastery?: Record<string, unknown> | null;
    candidates?: Candidate[];
    passages?: { next: string | null; starts: Candidate[] };
    estimateResult?: Record<string, unknown> | null;
    nextQuestionResult?: Record<string, unknown> | null;
    unlockedSkillIds?: string[];
    waitingOnQuestionId?: string | null;
    answeredQuestionIds?: string[];
    claimSucceeds?: boolean;
  } = {}
) {
  const questionsAnsweredBeforeThis = overrides.previousResponseCount ?? 19;

  const baseSession = {
    id: 'sess1',
    studentId: 'student1',
    skillId: 'skill1',
    sessionType: 'practice',
    status: 'active',
    questionsAnswered: questionsAnsweredBeforeThis,
    correctCount: questionsAnsweredBeforeThis, // all previous answers correct in this session
    meshScoreStart: 40,
    meshScoreEnd: null,
    thetaStart: 0,
    thetaEnd: null,
    startedAt: new Date('2026-01-01T00:00:00Z').toISOString(),
    completedAt: null,
    assignmentId: null,
    ...(overrides.session ?? {}),
  };

  const sessionForFindById = overrides.session === null ? null : baseSession;

  const activeSession =
    overrides.existingActiveSession == null
      ? null
      : { ...baseSession, ...overrides.existingActiveSession };

  const question = overrides.question === undefined ? QUESTION : overrides.question;

  const sessionRepo = {
    getQuestionState: vi.fn().mockResolvedValue({
      status: 'active',
      currentQuestionId: overrides.waitingOnQuestionId ?? null,
      answeredQuestionIds: overrides.answeredQuestionIds ?? [],
    }),
    hasResponse: vi.fn().mockResolvedValue(false),
    serveQuestion: vi.fn(async (_sessionId: string, questionId: string) => questionId),
    dropCurrentQuestion: vi.fn().mockResolvedValue(undefined),
    claimCurrentQuestion: vi.fn().mockResolvedValue(overrides.claimSucceeds ?? true),
    releaseClaim: vi.fn().mockResolvedValue(undefined),
    findSessionById: vi.fn().mockResolvedValue(sessionForFindById),
    findActiveSession: vi.fn().mockResolvedValue(activeSession),
    getSessionResponses: vi.fn().mockResolvedValue(
      Array.from({ length: questionsAnsweredBeforeThis }, (_, i) => ({
        questionId: `prior-${i}`,
        isCorrect: true,
        timeToAnswerMs: 1000,
        irtParams: { a: 1, b: 0, c: 0.25 },
      }))
    ),
    recordResponse: vi.fn().mockResolvedValue(undefined),
    createSession: vi.fn().mockResolvedValue({ ...baseSession, id: 'new-sess', status: 'active' }),
    completeSession: vi.fn().mockResolvedValue({
      ...baseSession,
      status: 'completed',
      completedAt: new Date('2026-01-01T00:05:00Z').toISOString(),
      questionsAnswered: questionsAnsweredBeforeThis + 1,
      // The one true source of session-scoped correctness: everything so far
      // was correct, plus this answer is correct too.
      correctCount: questionsAnsweredBeforeThis + 1,
    }),
  } as unknown as SessionRepository;

  const questionRepo = {
    findById: vi.fn().mockResolvedValue(question),
    findCandidates: vi.fn().mockResolvedValue(
      overrides.candidates ?? [
        { id: 'q2', irt: { a: 1, b: 0, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' },
      ]
    ),
    passageCandidates: vi.fn().mockResolvedValue(overrides.passages ?? { next: null, starts: [] }),
    toDTO: vi.fn().mockReturnValue({ id: (question as { id?: string } | null)?.id ?? 'q1' }),
    // Identity, so grading tests can submit bank ids directly. The masking
    // itself is covered in question.repository.test.ts.
    unmaskAnswer: vi.fn((_question: unknown, _sessionId: string, answer: string | string[]) => answer),
  } as unknown as QuestionRepository;

  const curriculumRepo = {
    findSkillById: vi.fn().mockResolvedValue(overrides.skill === undefined ? SKILL : overrides.skill),
    findMasteryForStudent: vi.fn().mockResolvedValue(
      overrides.mastery === undefined ? [MASTERY] : overrides.mastery === null ? [] : [overrides.mastery]
    ),
    computeUnlockedSkills: vi.fn().mockResolvedValue(overrides.unlockedSkillIds ?? ['skill1']),
    upsertMastery: vi.fn().mockResolvedValue(undefined),
  } as unknown as CurriculumRepository;

  const adaptiveClient = {
    estimate: vi.fn().mockResolvedValue(overrides.estimateResult === undefined ? null : overrides.estimateResult),
    nextQuestion: vi.fn().mockResolvedValue(
      overrides.nextQuestionResult === undefined ? null : overrides.nextQuestionResult
    ),
  } as unknown as AdaptiveEngineClient;

  const gamificationService = {
    processSessionAnswer: vi.fn().mockResolvedValue([]),
    processSessionCompleted: vi.fn().mockResolvedValue([]),
  } as unknown as GamificationService;

  return { sessionRepo, questionRepo, curriculumRepo, adaptiveClient, gamificationService, baseSession };
}

function makeService(deps: ReturnType<typeof makeDeps>) {
  return new SessionService(
    deps.sessionRepo,
    deps.questionRepo,
    deps.curriculumRepo,
    deps.adaptiveClient,
    deps.gamificationService
  );
}

beforeEach(() => {
  vi.mocked(logger.info).mockClear();
  vi.mocked(logger.warn).mockClear();
  vi.mocked(logger.error).mockClear();
});

describe('SessionService.startSession', () => {
  it('throws a 404 when the skill does not exist', async () => {
    const deps = makeDeps({ skill: null });
    const service = makeService(deps);

    await expect(
      service.startSession('student1', { skillId: 'skill-missing', sessionType: 'practice' })
    ).rejects.toMatchObject({ statusCode: 404, message: 'skill not found: skill-missing' });
  });

  it('creates a brand-new session using the existing mastery record for meshScoreStart/thetaStart', async () => {
    const deps = makeDeps({ mastery: MASTERY });
    const service = makeService(deps);

    const result = await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.sessionRepo.createSession).toHaveBeenCalledWith({
      studentId: 'student1',
      skillId: 'skill1',
      sessionType: 'practice',
      assignmentId: null,
      meshScoreStart: 40,
      thetaStart: 0.75,
    });
    expect(result.currentMeshScore).toBe(40);
    expect(result.skillName).toBe('Addition within 20');
    expect(logger.info).toHaveBeenCalledWith(
      { sessionId: 'new-sess', studentId: 'student1', skillId: 'skill1' },
      'Session started'
    );
    expect(deps.curriculumRepo.findMasteryForStudent).toHaveBeenCalledWith('student1', ['skill1']);
    expect(deps.questionRepo.findCandidates).toHaveBeenCalledWith('skill1', [], 20);
  });

  it('defaults meshScoreStart/thetaStart to 0 when there is no mastery record yet', async () => {
    const deps = makeDeps({ mastery: null });
    const service = makeService(deps);

    const result = await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.sessionRepo.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ meshScoreStart: 0, thetaStart: 0 })
    );
    expect(result.currentMeshScore).toBe(0);
  });

  it('passes assignmentId through when provided', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    await service.startSession('student1', {
      skillId: 'skill1',
      sessionType: 'assignment',
      assignmentId: 'assign-1',
    });

    expect(deps.sessionRepo.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ assignmentId: 'assign-1' })
    );
  });

  it('defaults assignmentId to null when not provided', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.sessionRepo.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ assignmentId: null })
    );
  });

  it('resumes an existing active session for the same skill, preferring resumeMastery over the session fields', async () => {
    const deps = makeDeps({
      existingActiveSession: { id: 'existing-1', skillId: 'skill1', thetaStart: 9, meshScoreStart: 99 },
      mastery: { studentId: 'student1', skillId: 'skill1', meshScore: 55, thetaEstimate: 1.23 },
    });
    const service = makeService(deps);

    const result = await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(result.session).toEqual(
      expect.objectContaining({ id: 'existing-1', skillId: 'skill1' })
    );
    expect(result.currentMeshScore).toBe(55);
    expect(deps.adaptiveClient.nextQuestion).toHaveBeenCalledWith(
      expect.objectContaining({ currentTheta: 1.23 })
    );
    expect(deps.sessionRepo.createSession).not.toHaveBeenCalled();
    expect(deps.curriculumRepo.findMasteryForStudent).toHaveBeenCalledWith('student1', ['skill1']);
  });

  it('resuming falls back to the existing session fields when no mastery record exists', async () => {
    const deps = makeDeps({
      existingActiveSession: { id: 'existing-2', skillId: 'skill1', thetaStart: 7, meshScoreStart: 77 },
      mastery: null,
    });
    const service = makeService(deps);

    const result = await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(result.currentMeshScore).toBe(77);
    expect(deps.adaptiveClient.nextQuestion).toHaveBeenCalledWith(
      expect.objectContaining({ currentTheta: 7 })
    );
  });

  it('does not attempt to resume an active session for a different skill', async () => {
    const deps = makeDeps({
      existingActiveSession: { id: 'existing-other', skillId: 'other-skill' },
      mastery: MASTERY,
    });
    const service = makeService(deps);

    const result = await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.sessionRepo.getSessionResponses).not.toHaveBeenCalled();
    expect(deps.sessionRepo.completeSession).not.toHaveBeenCalled();
    expect(deps.sessionRepo.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ meshScoreStart: 40, thetaStart: 0.75 })
    );
    expect(result.session.id).toBe('new-sess');
  });

  it('closes the stale session and falls through to create a fresh one when no questions remain to resume', async () => {
    const deps = makeDeps({
      existingActiveSession: { id: 'stale-session', skillId: 'skill1', thetaStart: 5, meshScoreStart: 50 },
      mastery: null,
    });
    vi.mocked(deps.questionRepo.findCandidates).mockResolvedValueOnce([]); // resume attempt: nothing left

    const service = makeService(deps);
    const result = await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.sessionRepo.completeSession).toHaveBeenCalledWith({
      sessionId: 'stale-session',
      meshScoreEnd: 50,
      thetaEnd: 5,
    });
    expect(deps.sessionRepo.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ meshScoreStart: 0, thetaStart: 0 })
    );
    expect(result.session.id).toBe('new-sess');
  });

  it('throws a 400 when there are no candidate questions at all for a fresh session', async () => {
    const deps = makeDeps({ candidates: [] });
    const service = makeService(deps);

    await expect(
      service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'No active questions available for skill: skill1',
    });
  });

  it('throws a 400 when a question is selected but findById cannot resolve it', async () => {
    const deps = makeDeps({
      candidates: [{ id: 'q9', irt: { a: 1, b: 0, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' }],
      question: null,
    });
    const service = makeService(deps);

    await expect(
      service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'No active questions available for skill: skill1',
    });
  });
});

describe('SessionService.submitAnswer — validation', () => {
  it('throws a 404 when the session does not exist', async () => {
    const deps = makeDeps({ session: null });
    const service = makeService(deps);

    await expect(
      service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 1000 })
    ).rejects.toMatchObject({ statusCode: 404, message: 'session not found: sess1' });
  });

  it('throws a 403 when the session belongs to a different student', async () => {
    const deps = makeDeps({ session: { studentId: 'someone-else' } });
    const service = makeService(deps);

    await expect(
      service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 1000 })
    ).rejects.toMatchObject({ statusCode: 403, message: 'Insufficient permissions' });
  });

  it('throws a 400 when the session is not active', async () => {
    const deps = makeDeps({ session: { status: 'completed' } });
    const service = makeService(deps);

    await expect(
      service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 1000 })
    ).rejects.toMatchObject({ statusCode: 409, code: 'SESSION_ENDED' });
  });

  it('throws a 404 when the question does not exist', async () => {
    const deps = makeDeps({ question: null, previousResponseCount: 2 });
    const service = makeService(deps);

    await expect(
      service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 1000 })
    ).rejects.toMatchObject({ statusCode: 404, message: 'question not found: q1' });
  });
});

describe('SessionService.submitAnswer — adaptive engine vs rule-based fallback', () => {
  it('uses the adaptive engine theta/meshScore when the engine responds', async () => {
    const deps = makeDeps({
      previousResponseCount: 2,
      mastery: MASTERY,
      estimateResult: { updatedTheta: 1.4, updatedMeshScore: 80, thetaStandardError: 0.05, meshScoreDelta: 40 },
    });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 1500,
    });

    expect(result.meshScore).toBe(80);
    expect(result.meshScoreDelta).toBe(40); // 80 - 40 (meshScoreBefore from mastery)
    expect(deps.sessionRepo.recordResponse).toHaveBeenCalledWith(
      expect.objectContaining({ thetaBefore: 0.75, thetaAfter: 1.4, meshScoreBefore: 40, meshScoreAfter: 80 })
    );
    expect(deps.curriculumRepo.findMasteryForStudent).toHaveBeenCalledWith('student1', ['skill1']);
  });

  it('never raises mastery on a wrong answer, even when the engine scores higher than the stored mastery', async () => {
    // A new skill starts at 0, but the engine puts theta 0 at 50: a first miss came back as +39.
    const deps = makeDeps({
      previousResponseCount: 0,
      mastery: { ...MASTERY, meshScore: 0, thetaEstimate: 0 },
      estimateResult: { updatedTheta: -0.3, updatedMeshScore: 39, thetaStandardError: 0.9, meshScoreDelta: -11 },
    });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'a', timeToAnswerMs: 1500 });

    expect(result.isCorrect).toBe(false);
    expect(result.meshScore).toBe(0);
    expect(result.meshScoreDelta).toBe(0);
    expect(deps.sessionRepo.recordResponse).toHaveBeenCalledWith(
      expect.objectContaining({ thetaAfter: -0.3, meshScoreBefore: 0, meshScoreAfter: 0 })
    );
  });

  it('never lowers mastery on a correct answer', async () => {
    const deps = makeDeps({
      previousResponseCount: 2,
      mastery: MASTERY,
      estimateResult: { updatedTheta: 0.8, updatedMeshScore: 35, thetaStandardError: 0.4, meshScoreDelta: 1 },
    });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 1500 });

    expect(result.isCorrect).toBe(true);
    expect(result.meshScore).toBe(40);
    expect(result.meshScoreDelta).toBe(0);
  });

  it('falls back to rule-based theta (+0.2) when the answer is correct and the engine is unavailable', async () => {
    const deps = makeDeps({ previousResponseCount: 2, mastery: MASTERY, estimateResult: null });
    const service = makeService(deps);

    await service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 1500 });

    expect(deps.sessionRepo.recordResponse).toHaveBeenCalledWith(
      expect.objectContaining({ thetaBefore: 0.75, thetaAfter: 0.95 })
    );
  });

  it('falls back to rule-based theta (-0.15) when the answer is incorrect and the engine is unavailable', async () => {
    const deps = makeDeps({ previousResponseCount: 2, mastery: MASTERY, estimateResult: null });
    const service = makeService(deps);

    await service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'a', timeToAnswerMs: 1500 });

    expect(deps.sessionRepo.recordResponse).toHaveBeenCalledWith(
      expect.objectContaining({ thetaBefore: 0.75, thetaAfter: 0.6, isCorrect: false })
    );
  });

  it('falls back to ruleBasedMeshScore for meshScoreAfter when the engine is unavailable', async () => {
    const deps = makeDeps({ previousResponseCount: 2, mastery: MASTERY, estimateResult: null });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 1500,
    });

    // ruleBasedMeshScore(40, true, 'medium') = 45
    expect(result.meshScore).toBe(45);
    expect(result.meshScoreDelta).toBe(5);
  });
});

describe('SessionService.submitAnswer — explanation.imageUrl', () => {
  it('omits imageUrl from the explanation when the question has none', async () => {
    const deps = makeDeps({ previousResponseCount: 2 });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 1000,
    });

    expect(result.explanation).toEqual({ text: 'because math' });
    expect(result.explanation).not.toHaveProperty('imageUrl');
  });

  it('includes imageUrl in the explanation when the question has one', async () => {
    const deps = makeDeps({
      previousResponseCount: 2,
      question: { ...QUESTION, explanation: { text: 'because math', imageUrl: 'https://cdn.test/x.png' } },
    });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 1000,
    });

    expect(result.explanation).toEqual({ text: 'because math', imageUrl: 'https://cdn.test/x.png' });
  });
});

describe('SessionService.submitAnswer — exact persistence & event payloads', () => {
  it('calls recordResponse with the exact computed fields', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    const service = makeService(deps);

    await service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 2000 });

    expect(deps.sessionRepo.recordResponse).toHaveBeenCalledWith({
      sessionId: 'sess1',
      studentId: 'student1',
      skillId: 'skill1',
      questionId: 'q1',
      answer: 'b',
      isCorrect: true,
      timeToAnswerMs: 2000,
      hintUsed: false,
      meshScoreBefore: 40,
      meshScoreAfter: 45,
      thetaBefore: 0.75,
      thetaAfter: 0.95,
      irtParams: { a: 1, b: 0, c: 0.25 },
    });
  });

  it('records that the student opened the hint, without changing the grade', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });

    const result = await makeService(deps).submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 2000, hintUsed: true });

    expect(result.isCorrect).toBe(true);
    expect(deps.sessionRepo.recordResponse).toHaveBeenCalledWith(expect.objectContaining({ hintUsed: true, isCorrect: true }));
  });

  it('grades and records the unmasked answer, and serves the next question masked for this session', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    vi.mocked(deps.questionRepo.unmaskAnswer).mockReturnValue('b');
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'cMaskedForB1',
      timeToAnswerMs: 2000,
    });

    expect(deps.questionRepo.unmaskAnswer).toHaveBeenCalledWith(QUESTION, 'sess1', 'cMaskedForB1');
    expect(result.isCorrect).toBe(true);
    expect(deps.sessionRepo.recordResponse).toHaveBeenCalledWith(expect.objectContaining({ answer: 'b' }));
    expect(deps.questionRepo.toDTO).toHaveBeenCalledWith(expect.anything(), 'sess1');
  });

  it('calls upsertMastery with the exact computed fields', async () => {
    const deps = makeDeps({
      previousResponseCount: 3,
      mastery: MASTERY,
      estimateResult: null,
      unlockedSkillIds: ['skill1'],
    });
    const service = makeService(deps);

    await service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 2000 });

    expect(deps.curriculumRepo.upsertMastery).toHaveBeenCalledWith({
      studentId: 'student1',
      skillId: 'skill1',
      meshScore: 45,
      thetaEstimate: 0.95,
      totalAttempts: 501,
      totalCorrect: 471,
      isUnlocked: true,
    });
  });

  it('completes the session with the exact completeSession payload', async () => {
    const deps = makeDeps({ previousResponseCount: 19, mastery: MASTERY, estimateResult: null });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.sessionComplete).toBe(true);
    expect(deps.sessionRepo.completeSession).toHaveBeenCalledWith({
      sessionId: 'sess1',
      meshScoreEnd: 45,
      thetaEnd: 0.95,
    });
    expect(logger.info).toHaveBeenCalledWith(
      { sessionId: 'sess1', meshScoreAfter: 45, questionsAnswered: 20 },
      'Session completed'
    );
    // startedAt 00:00:00Z -> completedAt 00:05:00Z = exactly 5 minutes.
    expect(result.finalStats!.durationMs).toBe(5 * 60 * 1000);
    // meshScoreAfter (45) - session.meshScoreStart (40), not + or any other op.
    expect(result.finalStats!.meshScoreChange).toBe(5);
  });

  it('accuracy falls back to 0 rather than dividing by zero in the (impossible in practice) zero-answered case', async () => {
    // questionsAnswered + 1 can never legitimately be 0, but the ternary
    // guard exists for it -- probe it directly with a contrived session.
    // candidates: [] forces completion via the "out of questions" branch
    // rather than the MAX/MIN thresholds, which answeredCount=0 could never satisfy.
    const deps = makeDeps({ previousResponseCount: -1, mastery: MASTERY, estimateResult: null, candidates: [] });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.finalStats!.questionsAnswered).toBe(0);
    expect(result.finalStats!.accuracy).toBe(0);
  });
});

describe('SessionService.submitAnswer — gamification failures are caught, not propagated', () => {
  it('catches a processSessionAnswer failure, logs it, and defaults badgesEarned to []', async () => {
    const gamificationError = new Error('gamification down');
    const deps = makeDeps({ previousResponseCount: 2 });
    vi.mocked(deps.gamificationService.processSessionAnswer).mockRejectedValueOnce(gamificationError);
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 1000,
    });

    expect(result.badgesEarned).toEqual([]);
    expect(logger.warn).toHaveBeenCalledWith(
      { err: gamificationError },
      'Gamification processing failed (non-critical)'
    );
  });

  it('catches a processSessionCompleted failure, logs it, and does not append completion badges', async () => {
    const gamificationError = new Error('completion gamification down');
    const deps = makeDeps({ previousResponseCount: 19 });
    vi.mocked(deps.gamificationService.processSessionAnswer).mockResolvedValueOnce([
      { id: 'badge-a', name: 'Badge A', description: '', iconUrl: '', earnedAt: '2026-01-01' },
    ]);
    vi.mocked(deps.gamificationService.processSessionCompleted).mockRejectedValueOnce(gamificationError);
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 1000,
    });

    expect(result.sessionComplete).toBe(true);
    expect(result.badgesEarned).toEqual([
      { id: 'badge-a', name: 'Badge A', description: '', iconUrl: '', earnedAt: '2026-01-01' },
    ]);
    expect(logger.warn).toHaveBeenCalledWith(
      { err: gamificationError },
      'Gamification session-completion processing failed (non-critical)'
    );
  });
});

describe('SessionService.submitAnswer — session completion', () => {
  it('calls processSessionCompleted (completion bonus + mastery badges) when the session ends', async () => {
    const deps = makeDeps({ previousResponseCount: 19 }); // this answer is the 20th -> MAX reached
    const service = makeService(deps);

    await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b', // correct option
      timeToAnswerMs: 2000,
    });

    expect(deps.gamificationService.processSessionCompleted).toHaveBeenCalledTimes(1);
    expect(deps.gamificationService.processSessionCompleted).toHaveBeenCalledWith(
      expect.objectContaining({ studentId: 'student1', sessionId: 'sess1', skillId: 'skill1' })
    );
  });

  it('does not select or return a next question once the session has already completed', async () => {
    const deps = makeDeps({ previousResponseCount: 19 }); // this answer is the 20th -> MAX reached
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.nextQuestion).toBeNull();
    expect(deps.adaptiveClient.nextQuestion).not.toHaveBeenCalled();
  });

  it('reports finalStats from session-scoped counts, not the skill\'s lifetime mastery totals', async () => {
    // Lifetime mastery totalCorrect is 470/500 — wildly different from this
    // session's own 20/20. finalStats must reflect the session, not the skill.
    const deps = makeDeps({ previousResponseCount: 19 });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.sessionComplete).toBe(true);
    expect(result.finalStats).toBeDefined();
    expect(result.finalStats!.questionsAnswered).toBe(20);
    expect(result.finalStats!.correctCount).toBe(20);
    expect(result.finalStats!.accuracy).toBe(1);
    // 20 correct answers * 10 XP + the session completion bonus (20 XP).
    // Must not be last-answer-xp * questionCount (the old, wrong formula).
    expect(result.finalStats!.xpEarned).toBe(20 * 10 + 20);
  });

  it('does not call processSessionCompleted for a mid-session answer', async () => {
    const deps = makeDeps({ previousResponseCount: 3 }); // 4th of 20 — not complete
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.sessionComplete).toBe(false);
    expect(deps.gamificationService.processSessionCompleted).not.toHaveBeenCalled();
  });

  it('does NOT complete at MAX_QUESTIONS_PER_SESSION - 1 (boundary just below MAX)', async () => {
    const deps = makeDeps({ previousResponseCount: 18, mastery: MASTERY, estimateResult: null }); // 19th answer
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.sessionComplete).toBe(false);
  });

  it('completes early once meshScoreAfter hits exactly 100 at exactly MIN_QUESTIONS_FOR_MASTERY answers', async () => {
    const deps = makeDeps({
      previousResponseCount: 4, // this is the 5th answer == MIN_QUESTIONS_FOR_MASTERY
      estimateResult: { updatedTheta: 2, updatedMeshScore: 100, thetaStandardError: 0, meshScoreDelta: 0 },
    });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.sessionComplete).toBe(true);
    expect(result.finalStats).toBeDefined();
    // sessionCorrectCount(5)*10 + completion bonus(20) + mastery bonus(50) since meshScoreAfter>=100
    expect(result.finalStats!.xpEarned).toBe(5 * 10 + 20 + 50);
  });

  it('does NOT complete one question short of MIN_QUESTIONS_FOR_MASTERY even at meshScore 100', async () => {
    const deps = makeDeps({
      previousResponseCount: 3, // this is the 4th answer, one short of MIN (5)
      estimateResult: { updatedTheta: 2, updatedMeshScore: 100, thetaStandardError: 0, meshScoreDelta: 0 },
    });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.sessionComplete).toBe(false);
  });

  it('does NOT complete at MIN_QUESTIONS_FOR_MASTERY answers when meshScoreAfter is 99, not 100', async () => {
    const deps = makeDeps({
      previousResponseCount: 4, // 5th answer == MIN
      estimateResult: { updatedTheta: 2, updatedMeshScore: 99, thetaStandardError: 0, meshScoreDelta: 0 },
    });
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.sessionComplete).toBe(false);
  });
});

describe('SessionService.submitAnswer — forced completion when out of unanswered questions', () => {
  it('ends the session (with finalStats) when no next question is available, before hitting MAX or MIN thresholds', async () => {
    const deps = makeDeps({ previousResponseCount: 2, candidates: [] }); // well under both thresholds
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.sessionComplete).toBe(true);
    expect(result.nextQuestion).toBeNull();
    expect(result.finalStats).toBeDefined();
    expect(deps.sessionRepo.completeSession).toHaveBeenCalledTimes(1);
  });

  it('does not force completion when a next question is available', async () => {
    const deps = makeDeps({ previousResponseCount: 2 }); // default non-empty candidates
    const service = makeService(deps);

    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: 'b',
      timeToAnswerMs: 2000,
    });

    expect(result.sessionComplete).toBe(false);
    expect(result.nextQuestion).not.toBeNull();
  });
});

describe('SessionService.submitAnswer — isUnlocked via computeUnlockedSkills', () => {
  it('sets isUnlocked true when computeUnlockedSkills includes this skill', async () => {
    const deps = makeDeps({ previousResponseCount: 2, unlockedSkillIds: ['skill1'] });
    const service = makeService(deps);

    await service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 1000 });

    expect(deps.curriculumRepo.upsertMastery).toHaveBeenCalledWith(
      expect.objectContaining({ isUnlocked: true })
    );
  });

  it('sets isUnlocked false when computeUnlockedSkills does not include this skill', async () => {
    const deps = makeDeps({ previousResponseCount: 2, unlockedSkillIds: ['some-other-skill'] });
    const service = makeService(deps);

    await service.submitAnswer('sess1', 'student1', { questionId: 'q1', answer: 'b', timeToAnswerMs: 1000 });

    expect(deps.curriculumRepo.upsertMastery).toHaveBeenCalledWith(
      expect.objectContaining({ isUnlocked: false })
    );
  });
});

describe('SessionService — selectNextQuestion (indirect)', () => {
  it('the adaptive engine selection is used directly, bypassing ruleBasedSelect', async () => {
    const candidates: Candidate[] = [
      { id: 'q-close', irt: { a: 1, b: 0, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' },
      { id: 'q-far', irt: { a: 1, b: 100, c: 0.25 }, difficultyTier: 'hard', calibrationStatus: 'calibrated' },
    ];
    const deps = makeDeps({
      mastery: { studentId: 'student1', skillId: 'skill1', meshScore: 0, thetaEstimate: 0 },
      candidates,
      nextQuestionResult: { questionId: 'q-far', expectedInformation: 1, selectionReason: 'max_information' },
    });
    const service = makeService(deps);

    await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.questionRepo.findById).toHaveBeenCalledWith('q-far');
  });

  it('falls back to ruleBasedSelect when the adaptive engine returns null', async () => {
    const candidates: Candidate[] = [
      { id: 'q-close', irt: { a: 1, b: 0, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' },
      { id: 'q-far', irt: { a: 1, b: 100, c: 0.25 }, difficultyTier: 'hard', calibrationStatus: 'calibrated' },
    ];
    const deps = makeDeps({
      mastery: { studentId: 'student1', skillId: 'skill1', meshScore: 0, thetaEstimate: 0 },
      candidates,
      nextQuestionResult: null,
    });
    const service = makeService(deps);

    await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.questionRepo.findById).toHaveBeenCalledWith('q-close');
  });
});

describe('SessionService — ruleBasedSelect (indirect)', () => {
  it('chooses the candidate whose IRT b-parameter is closest to current theta out of 3+ candidates', async () => {
    const candidates: Candidate[] = [
      { id: 'far-low', irt: { a: 1, b: -10, c: 0.25 }, difficultyTier: 'easy', calibrationStatus: 'calibrated' },
      { id: 'closest', irt: { a: 1, b: 0.5, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' },
      { id: 'far-high', irt: { a: 1, b: 10, c: 0.25 }, difficultyTier: 'hard', calibrationStatus: 'calibrated' },
    ];
    const deps = makeDeps({
      mastery: { studentId: 'student1', skillId: 'skill1', meshScore: 0, thetaEstimate: 0.4 },
      candidates,
      nextQuestionResult: null,
    });
    const service = makeService(deps);

    await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.questionRepo.findById).toHaveBeenCalledWith('closest');
  });

  it('breaks an exact-distance tie at random among the tied candidates only', async () => {
    // Uncalibrated items share b within a tier, so ties are the normal case;
    // always keeping the first would serve one runtime family per tier.
    const candidates: Candidate[] = [
      { id: 'a', irt: { a: 1, b: -1, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' },
      { id: 'far', irt: { a: 1, b: 3, c: 0.25 }, difficultyTier: 'hard', calibrationStatus: 'calibrated' },
      { id: 'b', irt: { a: 1, b: 1, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' },
    ];
    const picked = [];
    for (const random of [0, 0.49, 0.5, 0.99]) {
      vi.spyOn(Math, 'random').mockReturnValue(random);
      const deps = makeDeps({
        mastery: { studentId: 'student1', skillId: 'skill1', meshScore: 0, thetaEstimate: 0 },
        candidates,
        nextQuestionResult: null,
      });
      await makeService(deps).startSession('student1', { skillId: 'skill1', sessionType: 'practice' });
      picked.push(vi.mocked(deps.questionRepo.findById).mock.calls[0]![0]);
      vi.restoreAllMocks();
    }

    expect(picked).toEqual(['a', 'a', 'b', 'b']);
  });

  it('compares against theta with the correct sign on both sides of the distance comparison', async () => {
    // Crafted so that flipping the sign of `theta` on EITHER side of the
    // `Math.abs(curr.irt.b - theta) < Math.abs(prev.irt.b - theta)`
    // comparison picks a different (wrong) candidate than the true
    // closest-to-theta one -- a plain "pick the smallest distance" test
    // can't tell `- theta` from `+ theta` apart the way this one does.
    const candidates: Candidate[] = [
      { id: 'true-closest', irt: { a: 1, b: 5.1, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' },
      { id: 'decoy', irt: { a: 1, b: -5, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' },
      { id: 'far', irt: { a: 1, b: 15, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'calibrated' },
    ];
    const deps = makeDeps({
      mastery: { studentId: 'student1', skillId: 'skill1', meshScore: 0, thetaEstimate: 5 },
      candidates,
      nextQuestionResult: null,
    });
    const service = makeService(deps);

    await service.startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.questionRepo.findById).toHaveBeenCalledWith('true-closest');
  });
});

describe('SessionService — ruleBasedMeshScore (indirect via fallback path)', () => {
  async function scoreFor(
    currentScore: number,
    isCorrect: boolean,
    difficultyTier: string
  ): Promise<number> {
    const deps = makeDeps({
      previousResponseCount: 2,
      mastery: { studentId: 'student1', skillId: 'skill1', meshScore: currentScore, thetaEstimate: 0 },
      question: { ...QUESTION, difficultyTier },
      estimateResult: null,
    });
    const service = makeService(deps);
    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: 'q1',
      answer: isCorrect ? 'b' : 'a',
      timeToAnswerMs: 1000,
    });
    return result.meshScore;
  }

  it('correct answer, medium difficulty: gain = round(7 * 1.0 * (1 - 40/120)) = 5 -> 45', async () => {
    expect(await scoreFor(40, true, 'medium')).toBe(45);
  });

  it('incorrect answer, medium difficulty: penalty = round(5 * (1 + 40/100)) = 7 -> 33', async () => {
    expect(await scoreFor(40, false, 'medium')).toBe(33);
  });

  it('correct answer, hard difficulty multiplier (1.3): 50 -> 55', async () => {
    expect(await scoreFor(50, true, 'hard')).toBe(55);
  });

  it('correct answer, easy difficulty multiplier (0.8): 50 -> 53', async () => {
    expect(await scoreFor(50, true, 'easy')).toBe(53);
  });

  it('diminishing returns near 100: correct answer at 95 only gains 1 (vs 5 at 40)', async () => {
    expect(await scoreFor(95, true, 'medium')).toBe(96);
  });

  it('clamps to 100 when the raw gain would overshoot (hard difficulty at 99 -> 100, not 101)', async () => {
    expect(await scoreFor(99, true, 'hard')).toBe(100);
  });

  it('clamps to 0 when the raw penalty would go negative (medium difficulty at 2 -> 0, not -3)', async () => {
    expect(await scoreFor(2, false, 'medium')).toBe(0);
  });
});

describe('SessionService — evaluateAnswer', () => {
  async function evaluate(question: Record<string, unknown>, answer: string | string[]): Promise<boolean> {
    const deps = makeDeps({ previousResponseCount: 2, question });
    const service = makeService(deps);
    const result = await service.submitAnswer('sess1', 'student1', {
      questionId: question['id'] as string,
      answer,
      timeToAnswerMs: 1000,
    });
    return result.isCorrect;
  }

  describe('true_false', () => {
    it('is correct for the true option', async () => {
      expect(await evaluate(TRUE_FALSE_QUESTION, 't')).toBe(true);
    });

    it('is incorrect for the false option', async () => {
      expect(await evaluate(TRUE_FALSE_QUESTION, 'f')).toBe(false);
    });

    it('is incorrect (not a crash) for an answerId that matches no option at all', async () => {
      expect(await evaluate(TRUE_FALSE_QUESTION, 'not-a-real-option-id')).toBe(false);
    });
  });

  describe('fill_blank', () => {
    it('matches an accepted value exactly', async () => {
      expect(await evaluate(FILL_BLANK_QUESTION, 'Paris')).toBe(true);
    });

    it('matches case-insensitively', async () => {
      expect(await evaluate(FILL_BLANK_QUESTION, 'PARIS')).toBe(true);
    });

    it('matches with surrounding whitespace trimmed', async () => {
      expect(await evaluate(FILL_BLANK_QUESTION, '  paris  ')).toBe(true);
    });

    it('is incorrect for a non-matching value', async () => {
      expect(await evaluate(FILL_BLANK_QUESTION, 'London')).toBe(false);
    });

    it('reads a number the same with or without the commas between its digit groups', async () => {
      const big = { ...FILL_BLANK_QUESTION, answer: { acceptedValues: ['3400'], displayAnswer: '3400' } };
      expect(await evaluate(big, '3,400')).toBe(true);
      expect(await evaluate(big, '3400')).toBe(true);
      const bigger = { ...FILL_BLANK_QUESTION, answer: { acceptedValues: ['1,234,567'], displayAnswer: '1,234,567' } };
      expect(await evaluate(bigger, '1234567')).toBe(true);
      expect(await evaluate(bigger, '1,234,567')).toBe(true);
    });

    it('still needs the right digits around a comma', async () => {
      const big = { ...FILL_BLANK_QUESTION, answer: { acceptedValues: ['3400'], displayAnswer: '3400' } };
      expect(await evaluate(big, '3,40')).toBe(false);
      expect(await evaluate(big, '34,00')).toBe(false);
      expect(await evaluate(big, '3,4000')).toBe(false);
    });

    it('reads the first element when answer is given as an array', async () => {
      expect(await evaluate(FILL_BLANK_QUESTION, ['Paris'])).toBe(true);
    });

    it('is incorrect for an empty array answer', async () => {
      expect(await evaluate(FILL_BLANK_QUESTION, [])).toBe(false);
    });

    it('an empty array answer falls back to the empty string, not a placeholder', async () => {
      // Distinguishes the `answer[0] ?? ''` fallback's actual value: an
      // accepted value of '' only matches if the fallback is genuinely ''.
      const blankAcceptsEmpty = {
        ...FILL_BLANK_QUESTION,
        id: 'q-fb-empty',
        answer: { acceptedValues: [''], displayAnswer: '' },
      };
      expect(await evaluate(blankAcceptsEmpty, [])).toBe(true);
    });
  });

  describe('ordering', () => {
    it('is correct when items are in the exact correct order', async () => {
      expect(await evaluate(ORDERING_QUESTION, ['i1', 'i2', 'i3'])).toBe(true);
    });

    it('is incorrect when items are out of order', async () => {
      expect(await evaluate(ORDERING_QUESTION, ['i2', 'i1', 'i3'])).toBe(false);
    });

    it('is incorrect when the answer is not an array', async () => {
      // null (not a mere string) so that skipping the Array.isArray guard
      // would throw on `.indexOf` rather than coincidentally also
      // returning false -- a string answer can't distinguish the guard
      // from its absence here.
      expect(await evaluate(ORDERING_QUESTION, null as unknown as string)).toBe(false);
    });
  });

  describe('multi_select', () => {
    it('is correct for the exact correct set, regardless of order', async () => {
      expect(await evaluate(MULTI_SELECT_QUESTION, ['b', 'a'])).toBe(true);
    });

    it('is incorrect for a wrong-size set (too few)', async () => {
      expect(await evaluate(MULTI_SELECT_QUESTION, ['a'])).toBe(false);
    });

    it('is incorrect for a right-size set with a wrong member', async () => {
      expect(await evaluate(MULTI_SELECT_QUESTION, ['a', 'c'])).toBe(false);
    });

    it('is incorrect for a superset containing every correct id plus an extra wrong one', async () => {
      // Guards the size check specifically: without it, a loop that only
      // confirms every correct id is present (and never checks for extras)
      // would wrongly accept this as correct.
      expect(await evaluate(MULTI_SELECT_QUESTION, ['a', 'b', 'c'])).toBe(false);
    });

    it('is incorrect when the answer is not an array', async () => {
      // A number (not null): `new Set(null)` is spec'd to behave like an
      // empty iterable (no throw), so it can't distinguish the guard from
      // its absence -- the subsequent size check masks it either way. A
      // non-iterable like a number makes `new Set(...)` itself throw if
      // the guard is skipped.
      expect(await evaluate(MULTI_SELECT_QUESTION, 42 as unknown as string)).toBe(false);
    });
  });

  describe('matching', () => {
    it('is correct for exactly the correct pairs', async () => {
      expect(await evaluate(MATCHING_QUESTION, ['l1:r1', 'l2:r2'])).toBe(true);
    });

    it('is incorrect for mismatched pairs', async () => {
      expect(await evaluate(MATCHING_QUESTION, ['l1:r2', 'l2:r1'])).toBe(false);
    });

    it('is incorrect for a wrong-size set of pairs', async () => {
      expect(await evaluate(MATCHING_QUESTION, ['l1:r1'])).toBe(false);
    });

    it('is incorrect for a superset containing every correct pair plus an extra wrong one', async () => {
      expect(await evaluate(MATCHING_QUESTION, ['l1:r1', 'l2:r2', 'l3:r3'])).toBe(false);
    });

    it('is incorrect when the answer is not an array', async () => {
      expect(await evaluate(MATCHING_QUESTION, 42 as unknown as string)).toBe(false);
    });
  });

  describe('unhandled question type', () => {
    it('logs a warning and returns false', async () => {
      const isCorrect = await evaluate(UNHANDLED_QUESTION, 'anything');

      expect(isCorrect).toBe(false);
      expect(logger.warn).toHaveBeenCalledWith(
        { questionType: 'essay' },
        'Unhandled question type in evaluateAnswer'
      );
    });
  });
});

const answerQ1Again = { questionId: 'q1', answer: 'b', timeToAnswerMs: 2000 };

describe('SessionService — one graded answer per served question', () => {
  const answerQ1 = answerQ1Again;

  it('claims the question just before recording it, keyed on the stored session id', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    await makeService(deps).submitAnswer('sess1', 'student1', answerQ1);

    expect(deps.sessionRepo.claimCurrentQuestion).toHaveBeenCalledWith('sess1', 'q1');
    expect(vi.mocked(deps.sessionRepo.claimCurrentQuestion).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(deps.sessionRepo.recordResponse).mock.invocationCallOrder[0]!
    );
  });

  it('answers 409 and records nothing when the session is not waiting on that question', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null, claimSucceeds: false });

    await expect(makeService(deps).submitAnswer('sess1', 'student1', answerQ1)).rejects.toMatchObject({
      statusCode: 409,
      code: 'QUESTION_CLOSED',
    });
    expect(deps.sessionRepo.recordResponse).not.toHaveBeenCalled();
    expect(deps.curriculumRepo.upsertMastery).not.toHaveBeenCalled();
  });

  it('releases the claim when the response cannot be recorded, so the answer can be resubmitted', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    vi.mocked(deps.sessionRepo.recordResponse).mockRejectedValue(new Error('mongo down'));

    await expect(makeService(deps).submitAnswer('sess1', 'student1', answerQ1)).rejects.toThrow('mongo down');
    expect(deps.sessionRepo.releaseClaim).toHaveBeenCalledWith('sess1', 'q1');
  });

  it('serves the next question, not the one just answered, as the one the session waits on', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    await makeService(deps).submitAnswer('sess1', 'student1', answerQ1);

    expect(deps.sessionRepo.serveQuestion).toHaveBeenCalledWith('sess1', 'q2');
    expect(deps.sessionRepo.serveQuestion).not.toHaveBeenCalledWith('sess1', 'q1');
  });

  it('leaves out questions claimed but not yet recorded when picking the next one', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null, answeredQuestionIds: ['q_claimed'] });
    await makeService(deps).submitAnswer('sess1', 'student1', answerQ1);

    const excluded = vi.mocked(deps.questionRepo.findCandidates).mock.calls[0]![1];
    expect(excluded).toEqual(expect.arrayContaining(['q_claimed', 'q1']));
  });

  it('serves whichever question a concurrent request served first', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    vi.mocked(deps.sessionRepo.serveQuestion).mockResolvedValue('q_other');
    await makeService(deps).submitAnswer('sess1', 'student1', answerQ1);

    expect(deps.questionRepo.findById).toHaveBeenLastCalledWith('q_other');
  });

  it("serves a passage's next question without asking the engine", async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, passages: { next: 'q_p2', starts: [] } });
    await makeService(deps).submitAnswer('sess1', 'student1', answerQ1);

    expect(deps.sessionRepo.serveQuestion).toHaveBeenCalledWith('sess1', 'q_p2');
    expect(deps.adaptiveClient.nextQuestion).not.toHaveBeenCalled();
    expect(deps.questionRepo.findCandidates).not.toHaveBeenCalled();
  });

  it('offers new passages to the engine with the other candidates, and only passages that fit the questions left', async () => {
    const start = { id: 'q_p1', irt: { a: 1, b: 0.5, c: 0.25 }, difficultyTier: 'medium', calibrationStatus: 'uncalibrated' };
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, passages: { next: null, starts: [start] } });
    await makeService(deps).submitAnswer('sess1', 'student1', answerQ1);

    const [, excluded, slotsLeft] = vi.mocked(deps.questionRepo.passageCandidates).mock.calls[0]!;
    expect(slotsLeft).toBe(20 - excluded.length);
    const offered = vi.mocked(deps.adaptiveClient.nextQuestion).mock.calls[0]![0].candidateQuestions.map((c) => c.id);
    expect(offered).toEqual(['q_p1', 'q2']);
  });

  it('makes the first question of a new session the one it waits on', async () => {
    const deps = makeDeps({ existingActiveSession: null });
    await makeService(deps).startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.sessionRepo.serveQuestion).toHaveBeenCalledWith('new-sess', 'q2');
  });

  it('on resume, re-serves the waiting question without picking a new one or reading past responses', async () => {
    const deps = makeDeps({ existingActiveSession: { skillId: 'skill1' }, waitingOnQuestionId: 'q1' });
    const result = await makeService(deps).startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.questionRepo.toDTO).toHaveBeenCalledWith(QUESTION, 'sess1');
    expect(deps.questionRepo.findCandidates).not.toHaveBeenCalled();
    expect(deps.sessionRepo.getSessionResponses).not.toHaveBeenCalled();
    expect(result.firstQuestion).toEqual({ id: 'q1' });
  });

  it.each([
    ['no longer exists (e.g. after a reseed)', null],
    ['was retired', { ...QUESTION, id: 'q_old', status: 'retired' }],
  ])('on resume, stops waiting on a question that %s and picks a new one', async (_label, stored) => {
    const deps = makeDeps({ existingActiveSession: { skillId: 'skill1' }, waitingOnQuestionId: 'q_old' });
    vi.mocked(deps.questionRepo.findById).mockImplementation(async (id: string) =>
      (id === 'q_old' ? stored : QUESTION) as never
    );
    await makeService(deps).startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(deps.sessionRepo.dropCurrentQuestion).toHaveBeenCalledWith('sess1', 'q_old');
    expect(deps.questionRepo.findCandidates).toHaveBeenCalled();
    expect(deps.sessionRepo.serveQuestion).toHaveBeenCalledWith('sess1', 'q2');
  });

  it('a start whose new session was abandoned by a concurrent start resumes the session that won', async () => {
    const deps = makeDeps({ existingActiveSession: null });
    vi.mocked(deps.sessionRepo.getQuestionState).mockResolvedValueOnce({
      status: 'abandoned',
      currentQuestionId: null,
      answeredQuestionIds: [],
    });
    vi.mocked(deps.sessionRepo.findActiveSession)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...deps.baseSession, id: 'winner', skillId: 'skill1' } as never);

    const result = await makeService(deps).startSession('student1', { skillId: 'skill1', sessionType: 'practice' });

    expect(result.session.id).toBe('winner');
    expect(deps.sessionRepo.createSession).toHaveBeenCalledTimes(1);
  });

  it('still reports no questions when the new session is active but nothing can be served', async () => {
    const deps = makeDeps({ existingActiveSession: null, candidates: [] });

    await expect(
      makeService(deps).startSession('student1', { skillId: 'skill1', sessionType: 'practice' })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('tries another candidate when its pick was claimed before it could be served', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    vi.mocked(deps.sessionRepo.serveQuestion).mockResolvedValueOnce(null);

    const result = await makeService(deps).submitAnswer('sess1', 'student1', answerQ1Again);

    expect(deps.sessionRepo.serveQuestion).toHaveBeenCalledTimes(2);
    expect(result.sessionComplete).toBe(false);
    expect(result.nextQuestion).not.toBeNull();
  });

  it('an answer whose session another tab ended gets SESSION_ENDED, and the session is not completed or rewarded', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    vi.mocked(deps.sessionRepo.getQuestionState).mockResolvedValue({
      status: 'abandoned',
      currentQuestionId: null,
      answeredQuestionIds: ['q1'],
    });

    await expect(makeService(deps).submitAnswer('sess1', 'student1', answerQ1Again)).rejects.toMatchObject({
      statusCode: 409,
      code: 'SESSION_ENDED',
    });
    expect(deps.sessionRepo.completeSession).not.toHaveBeenCalled();
    expect(deps.gamificationService.processSessionCompleted).not.toHaveBeenCalled();
  });

  it('keeps the claim when the response was stored before recording failed, so it is never graded twice', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    vi.mocked(deps.sessionRepo.recordResponse).mockRejectedValue(new Error('counter update failed'));
    vi.mocked(deps.sessionRepo.hasResponse).mockResolvedValue(true);

    await expect(makeService(deps).submitAnswer('sess1', 'student1', answerQ1Again)).rejects.toThrow('counter update failed');
    expect(deps.sessionRepo.releaseClaim).not.toHaveBeenCalled();
  });

  it('records and checks responses under the stored session id, not the URL\'s spelling of it', async () => {
    const deps = makeDeps({ previousResponseCount: 3, mastery: MASTERY, estimateResult: null });
    vi.mocked(deps.sessionRepo.recordResponse).mockRejectedValue(new Error('counter update failed'));

    await expect(makeService(deps).submitAnswer('SESS1', 'student1', answerQ1Again)).rejects.toThrow();
    expect(deps.sessionRepo.recordResponse).toHaveBeenCalledWith(expect.objectContaining({ sessionId: 'sess1' }));
    expect(deps.sessionRepo.hasResponse).toHaveBeenCalledWith('sess1', 'q1');
  });
});
