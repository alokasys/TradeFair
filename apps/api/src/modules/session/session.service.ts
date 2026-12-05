/**
 * Session Service — orchestrates the learning loop.
 *
 * Sequence for each answer submission:
 *  1. Validate session ownership
 *  2. Evaluate answer correctness
 *  3. Call adaptive engine to update theta + get next question
 *     (falls back to rule-based if engine is unavailable)
 *  4. Persist response event
 *  5. Determine if session is complete
 *  6. Update mastery record
 */
import type { QuestionDTO, StartSessionResponse, SubmitAnswerResponse } from '@cognimesh/shared-types';
import { AppError, Errors } from '../../middleware/error-handler.js';
import { logger } from '../../lib/logger.js';
import type { CurriculumRepository } from '../curriculum/curriculum.repository.js';
import type { AdaptiveEngineClient } from './adaptive.client.js';
import type { QuestionRepository } from './question.repository.js';
import type { SessionRepository } from './session.repository.js';
import {
  CORRECT_ANSWER_XP,
  MASTERY_XP_BONUS,
  SESSION_COMPLETION_XP_BONUS,
  type GamificationService,
} from '../gamification/gamification.service.js';

// Both are 409s; the page reloads on QUESTION_CLOSED (the session waits on a
// different question) but only explains SESSION_ENDED, since reloading could
// abandon another tab's session for a different skill.
const questionClosed = () =>
  new AppError('QUESTION_CLOSED', 'This question is no longer open. Refresh the page to keep going.', 409);
const sessionEnded = () =>
  new AppError('SESSION_ENDED', 'This practice session has ended. Refresh the page to keep going.', 409);

// Session completes after this many questions answered
const MAX_QUESTIONS_PER_SESSION = 20;
// Minimum questions before allowing early completion (mesh score 100)
const MIN_QUESTIONS_FOR_MASTERY = 5;

export class SessionService {
  constructor(
    private readonly sessionRepo: SessionRepository,
    private readonly questionRepo: QuestionRepository,
    private readonly curriculumRepo: CurriculumRepository,
    private readonly adaptiveClient: AdaptiveEngineClient,
    private readonly gamificationService: GamificationService
  ) {}

  async startSession(
    studentId: string,
    input: { skillId: string; sessionType: string; assignmentId?: string }
  ): Promise<StartSessionResponse> {
    try {
      return await this.start(studentId, input);
    } catch (err) {
      // A concurrent start (e.g. a double reload) abandoned the session this
      // one was using; resume the one that won instead of failing.
      if (err instanceof AppError && err.code === 'SESSION_ENDED') return this.start(studentId, input);
      throw err;
    }
  }

  private async start(
    studentId: string,
    input: { skillId: string; sessionType: string; assignmentId?: string }
  ): Promise<StartSessionResponse> {
    const skill = await this.curriculumRepo.findSkillById(input.skillId);
    if (!skill) throw Errors.notFound('skill', input.skillId);

    // Resume existing active session if one exists for this skill
    const existingSession = await this.sessionRepo.findActiveSession(studentId);
    if (existingSession && existingSession.skillId === input.skillId) {
      const resumeMastery = (
        await this.curriculumRepo.findMasteryForStudent(studentId, [input.skillId])
      )[0];
      const resumeTheta = resumeMastery?.thetaEstimate ?? existingSession.thetaStart;
      const resumeMeshScore = resumeMastery?.meshScore ?? existingSession.meshScoreStart;

      // Re-serve the question the session is waiting on rather than picking a
      // new one, so overlapping reloads can't leave the page showing a
      // question the session no longer accepts an answer to.
      const nextQ =
        (await this.waitingQuestion(existingSession.id)) ??
        (await this.selectNextQuestion(
          existingSession.id,
          input.skillId,
          resumeTheta,
          (await this.sessionRepo.getSessionResponses(existingSession.id)).map((r) => r.questionId),
          existingSession.sessionType
        ));
      if (nextQ) {
        return {
          session: existingSession,
          firstQuestion: nextQ,
          currentMeshScore: resumeMeshScore,
          skillName: skill.name,
        };
      }

      // No unanswered questions left for this skill — the session can never
      // progress. Close it out instead of leaving it "active" forever, so a
      // fresh session gets created below rather than resuming to a dead end
      // on every future visit.
      await this.sessionRepo.completeSession({
        sessionId: existingSession.id,
        meshScoreEnd: resumeMeshScore,
        thetaEnd: resumeTheta,
      });
    }

    // Get current mastery state
    const [masteryRecords] = await Promise.all([
      this.curriculumRepo.findMasteryForStudent(studentId, [input.skillId]),
    ]);
    const currentMastery = masteryRecords[0];
    const meshScoreStart = currentMastery?.meshScore ?? 0;
    const thetaStart = currentMastery?.thetaEstimate ?? 0;

    const session = await this.sessionRepo.createSession({
      studentId,
      skillId: input.skillId,
      sessionType: input.sessionType,
      assignmentId: input.assignmentId ?? null,
      meshScoreStart,
      thetaStart,
    });

    const firstQuestion = await this.selectNextQuestion(
      session.id,
      input.skillId,
      thetaStart,
      [],
      input.sessionType
    );

    if (!firstQuestion) {
      throw Errors.badRequest(`No active questions available for skill: ${input.skillId}`);
    }

    logger.info({ sessionId: session.id, studentId, skillId: input.skillId }, 'Session started');

    return {
      session,
      firstQuestion,
      currentMeshScore: meshScoreStart,
      skillName: skill.name,
    };
  }

  async submitAnswer(
    requestedSessionId: string,
    studentId: string,
    input: { questionId: string; answer: string | string[]; timeToAnswerMs: number; hintUsed?: boolean }
  ): Promise<SubmitAnswerResponse> {
    const session = await this.sessionRepo.findSessionById(requestedSessionId);
    if (!session) throw Errors.notFound('session', requestedSessionId);
    // The stored id from here on, not the URL's: Postgres matches a uuid in
    // any case, but Mongo looks responses up by the exact string.
    const sessionId = session.id;
    if (session.studentId !== studentId) throw Errors.forbidden();
    if (session.status !== 'active') {
      throw sessionEnded();
    }

    // Fetch the question to evaluate correctness
    const question = await this.questionRepo.findById(input.questionId);
    if (!question) throw Errors.notFound('question', input.questionId);

    const answer = this.questionRepo.unmaskAnswer(question, session.id, input.answer);
    const isCorrect = this.evaluateAnswer(question as unknown as Record<string, unknown>, answer);

    // Get current mastery state for this skill
    const masteryRecords = await this.curriculumRepo.findMasteryForStudent(studentId, [
      session.skillId,
    ]);
    const currentMastery = masteryRecords[0];
    const thetaBefore = currentMastery?.thetaEstimate ?? session.thetaStart;
    const meshScoreBefore = currentMastery?.meshScore ?? session.meshScoreStart;

    // Update ability estimate via adaptive engine (or fall back)
    const previousResponses = await this.sessionRepo.getSessionResponses(sessionId);
    const estimateResult = await this.adaptiveClient.estimate({
      skillId: session.skillId,
      currentTheta: thetaBefore,
      priorResponses: previousResponses.map((r) => ({
        questionId: r.questionId,
        isCorrect: r.isCorrect,
        timeToAnswerMs: r.timeToAnswerMs,
        irtParams: r.irtParams, // Use IRT params stored at response time, not current question params
      })),
      latestResponse: {
        questionId: input.questionId,
        isCorrect,
        timeToAnswerMs: input.timeToAnswerMs,
        irtParams: question.irt,
      },
    });

    // Fallback: rule-based score update if adaptive engine unavailable
    const thetaAfter = estimateResult?.updatedTheta ?? thetaBefore + (isCorrect ? 0.2 : -0.15);
    const scored = estimateResult?.updatedMeshScore ?? this.ruleBasedMeshScore(meshScoreBefore, isCorrect, question.difficultyTier);
    // Mastery only moves the way the answer went. The engine's scale puts a
    // new student (theta 0) at 50 while a skill starts at 0 here, so a first
    // wrong answer came back as "+39 mastery". Theta, which picks the next
    // question, still takes the engine's estimate.
    const meshScoreAfter = isCorrect ? Math.max(meshScoreBefore, scored) : Math.min(meshScoreBefore, scored);
    const meshScoreDelta = meshScoreAfter - meshScoreBefore;

    // Only the question this session is waiting on can be graded, and only
    // once; otherwise a student could answer wrong, read the explanation that
    // comes back, and resubmit for credit. Claimed just before the first
    // write, so a failure before here costs the student nothing.
    if (!(await this.sessionRepo.claimCurrentQuestion(session.id, input.questionId))) {
      throw questionClosed();
    }

    // Persist the response (including IRT params for accurate replay)
    try {
      await this.sessionRepo.recordResponse({
        sessionId,
        studentId,
        skillId: session.skillId,
        questionId: input.questionId,
        answer,
        isCorrect,
        timeToAnswerMs: input.timeToAnswerMs,
        hintUsed: input.hintUsed ?? false,
        meshScoreBefore,
        meshScoreAfter,
        thetaBefore,
        thetaAfter,
        irtParams: question.irt,
      });
    } catch (err) {
      // Release only if nothing was stored: recordResponse is two writes, and
      // releasing after the first would let the answer be graded twice.
      const stored = await this.sessionRepo.hasResponse(session.id, input.questionId).catch(() => true);
      if (!stored) {
        await this.sessionRepo
          .releaseClaim(session.id, input.questionId)
          .catch((releaseErr) => logger.error({ err: releaseErr, sessionId }, 'Could not release question claim'));
      }
      throw err;
    }

    // Update mastery record
    const newTotalAttempts = (currentMastery?.totalAttempts ?? 0) + 1;
    const newTotalCorrect = (currentMastery?.totalCorrect ?? 0) + (isCorrect ? 1 : 0);
    const unlockedIds = await this.curriculumRepo.computeUnlockedSkills(
      studentId,
      question.subject,
      question.gradeLevel
    );

    await this.curriculumRepo.upsertMastery({
      studentId,
      skillId: session.skillId,
      meshScore: meshScoreAfter,
      thetaEstimate: thetaAfter,
      totalAttempts: newTotalAttempts,
      totalCorrect: newTotalCorrect,
      isUnlocked: unlockedIds.includes(session.skillId),
    });

    // Process gamification (fire and forget — never block the learning loop)
    const xpEarned = isCorrect ? CORRECT_ANSWER_XP : 0;
    let badgesEarned = await this.gamificationService
      .processSessionAnswer({
        studentId,
        sessionId,
        questionId: input.questionId,
        skillId: session.skillId,
        isCorrect,
        meshScoreAfter,
        xpAmount: xpEarned,
      })
      .catch((err) => {
        logger.warn({ err }, 'Gamification processing failed (non-critical)');
        return [];
      });

    // Determine if session is complete
    const answeredCount = session.questionsAnswered + 1;
    let sessionComplete =
      answeredCount >= MAX_QUESTIONS_PER_SESSION ||
      (meshScoreAfter >= 100 && answeredCount >= MIN_QUESTIONS_FOR_MASTERY);

    let nextQuestion: QuestionDTO | null = null;
    let finalStats = undefined;

    if (!sessionComplete) {
      const allPreviousIds = [...previousResponses.map((r) => r.questionId), input.questionId];
      nextQuestion = await this.selectNextQuestion(
        session.id,
        session.skillId,
        thetaAfter,
        allPreviousIds,
        session.sessionType
      );
      // Out of unanswered questions for this skill before hitting the normal
      // completion thresholds — end the session here rather than returning
      // sessionComplete: false with no question to serve, which left the
      // session "active" forever with no finalStats ever recorded.
      if (!nextQuestion) sessionComplete = true;
    }

    if (sessionComplete) {
      const completedSession = await this.sessionRepo.completeSession({
        sessionId,
        meshScoreEnd: meshScoreAfter,
        thetaEnd: thetaAfter,
      });

      const durationMs = completedSession.completedAt
        ? new Date(completedSession.completedAt).getTime() -
          new Date(completedSession.startedAt).getTime()
        : 0;

      // Session-completion bonus XP + any badges that only trigger on completion
      // (e.g. "skill mastered"). Must run in addition to the per-answer badge
      // check above — it's a separate trigger, not a replacement for it.
      const completionBadges = await this.gamificationService
        .processSessionCompleted({
          studentId,
          sessionId,
          skillId: session.skillId,
          meshScoreEnd: meshScoreAfter,
          xpBonus: SESSION_COMPLETION_XP_BONUS,
        })
        .catch((err) => {
          logger.warn({ err }, 'Gamification session-completion processing failed (non-critical)');
          return [];
        });
      badgesEarned = [...badgesEarned, ...completionBadges];

      const sessionCorrectCount = completedSession.correctCount;
      finalStats = {
        questionsAnswered: answeredCount,
        correctCount: sessionCorrectCount,
        accuracy: answeredCount > 0 ? sessionCorrectCount / answeredCount : 0,
        durationMs,
        meshScoreChange: meshScoreAfter - session.meshScoreStart,
        xpEarned:
          sessionCorrectCount * CORRECT_ANSWER_XP +
          SESSION_COMPLETION_XP_BONUS +
          (meshScoreAfter >= 100 ? MASTERY_XP_BONUS : 0),
      };

      logger.info(
        { sessionId, meshScoreAfter, questionsAnswered: answeredCount },
        'Session completed'
      );
    }

    return {
      isCorrect,
      explanation: {
        text: question.explanation.text,
        ...(question.explanation.imageUrl && { imageUrl: question.explanation.imageUrl }),
      },
      meshScore: meshScoreAfter,
      meshScoreDelta,
      xpEarned,
      badgesEarned,
      nextQuestion,
      sessionComplete,
      ...(finalStats !== undefined && { finalStats }),
    };
  }

  /** The question the session is waiting on, if it still exists and is active. */
  private async waitingQuestion(sessionId: string): Promise<QuestionDTO | null> {
    const { currentQuestionId } = await this.sessionRepo.getQuestionState(sessionId);
    if (!currentQuestionId) return null;

    const question = await this.questionRepo.findById(currentQuestionId);
    if (question?.status === 'active') return this.questionRepo.toDTO(question, sessionId);

    await this.sessionRepo.dropCurrentQuestion(sessionId, currentQuestionId);
    return null;
  }

  private async selectNextQuestion(
    sessionId: string,
    skillId: string,
    currentTheta: number,
    answeredIds: string[],
    sessionType: string
  ): Promise<QuestionDTO | null> {
    // A few tries: a concurrent submit can claim the pick between choosing
    // and serving it, and then another candidate should be served instead.
    for (let attempt = 0; attempt < 3; attempt++) {
      const state = await this.sessionRepo.getQuestionState(sessionId);
      if (state.status !== 'active') throw sessionEnded();

      // Questions claimed but not yet in session_responses are excluded too.
      const excludeIds = [...new Set([...answeredIds, ...state.answeredQuestionIds])];
      const served = await this.pickAndServe(sessionId, skillId, currentTheta, excludeIds, sessionType);
      if (served !== 'taken') return served;
    }
    return null;
  }

  /** Null if no candidates are left; 'taken' if the pick was claimed before it could be served. */
  private async pickAndServe(
    sessionId: string,
    skillId: string,
    currentTheta: number,
    excludeIds: string[],
    sessionType: string
  ): Promise<QuestionDTO | null | 'taken'> {
    const passages = await this.questionRepo.passageCandidates(skillId, excludeIds, MAX_QUESTIONS_PER_SESSION - excludeIds.length);
    if (passages.next) return this.serve(sessionId, passages.next);

    const candidates = [...passages.starts, ...(await this.questionRepo.findCandidates(skillId, excludeIds, 20))];
    if (candidates.length === 0) return null;

    // Ask adaptive engine for optimal selection
    const typedCandidates = candidates.map((c) => ({
      id: c.id,
      irt: c.irt,
      difficultyTier: c.difficultyTier as 'easy' | 'medium' | 'hard',
      calibrationStatus: c.calibrationStatus as 'uncalibrated' | 'calibrating' | 'calibrated',
    }));

    const engineResult = await this.adaptiveClient.nextQuestion({
      skillId,
      currentTheta,
      answeredQuestionIds: excludeIds,
      sessionType: sessionType as 'practice' | 'assignment' | 'diagnostic',
      candidateQuestions: typedCandidates,
    });

    const selectedId = engineResult?.questionId ?? this.ruleBasedSelect(candidates, currentTheta);
    return this.serve(sessionId, selectedId);
  }

  private async serve(sessionId: string, questionId: string): Promise<QuestionDTO | null | 'taken'> {
    const servedId = await this.sessionRepo.serveQuestion(sessionId, questionId);
    if (!servedId) return 'taken';
    const question = await this.questionRepo.findById(servedId);
    return question ? this.questionRepo.toDTO(question, sessionId) : null;
  }

  /**
   * Rule-based fallback: select question closest to current ability level.
   * Used when the adaptive engine circuit breaker is open.
   */
  private ruleBasedSelect(
    candidates: Array<{ id: string; irt: { a: number; b: number; c: number }; difficultyTier: string }>,
    theta: number
  ): string {
    // Pick the question with b-parameter closest to current theta. Ties are
    // common (uncalibrated items share b by tier), so they're broken at random;
    // keeping the first would serve one runtime family per tier, every time.
    const distance = (c: { irt: { b: number } }) => Math.abs(c.irt.b - theta);
    const nearest = Math.min(...candidates.map(distance));
    const tied = candidates.filter((c) => distance(c) === nearest);
    return tied[Math.floor(Math.random() * tied.length)]!.id;
  }

  /**
   * Rule-based MeshScore update — used when adaptive engine is unavailable.
   * Simpler than IRT but still considers difficulty.
   */
  private ruleBasedMeshScore(
    currentScore: number,
    isCorrect: boolean,
    difficultyTier: string
  ): number {
    const difficultyMultiplier = difficultyTier === 'hard' ? 1.3 : difficultyTier === 'easy' ? 0.8 : 1.0;

    if (isCorrect) {
      // Diminishing returns as score approaches 100
      const gain = Math.round(7 * difficultyMultiplier * (1 - currentScore / 120));
      return Math.min(100, currentScore + Math.max(1, gain));
    } else {
      // Penalty scales with current score (more to lose at higher scores)
      const penalty = Math.round(5 * (1 + currentScore / 100));
      return Math.max(0, currentScore - penalty);
    }
  }

  private evaluateAnswer(question: Record<string, unknown>, answer: string | string[]): boolean {
    if (question['questionType'] === 'multiple_choice' || question['questionType'] === 'true_false') {
      const options = question['options'] as Array<{ id: string; isCorrect: boolean }>;
      const answerId = Array.isArray(answer) ? answer[0] : answer;
      return options.find((o) => o.id === answerId)?.isCorrect ?? false;
    }

    if (question['questionType'] === 'fill_blank') {
      const fillAnswer = question['answer'] as { acceptedValues: string[] };
      // Case doesn't count, and neither do the commas in 3,400: a student
      // may write a big number either way.
      const plain = (v: string) => v.trim().toLowerCase().replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
      const studentAnswer = plain(Array.isArray(answer) ? (answer[0] ?? '') : answer);
      return fillAnswer.acceptedValues.some((v) => plain(v) === studentAnswer);
    }

    if (question['questionType'] === 'ordering') {
      const items = question['items'] as Array<{ id: string; correctPosition: number }>;
      if (!Array.isArray(answer)) return false;
      return items.every((item) => {
        const studentPos = answer.indexOf(item.id);
        return studentPos === item.correctPosition;
      });
    }

    if (question['questionType'] === 'multi_select') {
      const options = question['options'] as Array<{ id: string; isCorrect: boolean }>;
      if (!Array.isArray(answer)) return false;
      const correctIds = new Set(options.filter((o) => o.isCorrect).map((o) => o.id));
      const answerIds = new Set(answer);
      if (correctIds.size !== answerIds.size) return false;
      for (const id of correctIds) {
        if (!answerIds.has(id)) return false;
      }
      return true;
    }

    if (question['questionType'] === 'matching') {
      const pairs = question['pairs'] as Array<{ leftId: string; rightId: string }>;
      if (!Array.isArray(answer)) return false;
      const correctPairs = new Set(pairs.map((p) => `${p.leftId}:${p.rightId}`));
      const answerPairs = new Set(answer);
      if (correctPairs.size !== answerPairs.size) return false;
      for (const pair of correctPairs) {
        if (!answerPairs.has(pair)) return false;
      }
      return true;
    }

    logger.warn({ questionType: question['questionType'] }, 'Unhandled question type in evaluateAnswer');
    return false;
  }
}
