'use client';

import AppLayout from '@/components/layout/AppLayout';
import Confetti from '@/components/Confetti';
import Link from 'next/link';
import { api, ApiError, type Question, type Recommendation, type SubmitAnswerResponse } from '@/lib/api';
import { getMe } from '@/lib/auth';
import { Fragment, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { breakAfterOperators } from '@/lib/math-text';
import QuestionFigure from '@/components/figures/QuestionFigure';
import PassagePanel from '@/components/PassagePanel';
import { citedParagraphs, sectionWord } from '@/lib/passages';

// ── State machine ─────────────────────────────────────────────────────────────
type Phase =
  | { name: 'loading' }
  | { name: 'error'; message: string }
  | {
      name: 'answering';
      sessionId: string;
      question: Question;
      questionNum: number;
      meshScore: number;
      skillName: string;
      xpTotal: number;
      startedAt: number;
    }
  | { name: 'submitting'; sessionId: string; question: Question; questionNum: number; meshScore: number; skillName: string; xpTotal: number; startedAt: number }
  | {
      name: 'feedback';
      result: SubmitAnswerResponse;
      question: Question;
      meshScoreBefore: number;
      sessionId: string;
      questionNum: number;
      skillName: string;
      xpTotal: number;
    }
  | { name: 'complete'; result: SubmitAnswerResponse; skillName: string; xpTotal: number };

// The hash must avalanche: bank ids are sequential ('a','b','c' / 'r0','r1'),
// and a plain polynomial hash of seed+id differs by 1 per item, so sorting by
// it returned the answer order unchanged for every ordering/matching question.
function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

// The API already shuffles choices and gives them per-session ids; this second,
// display-only shuffle is keyed on the question id so the order is stable
// across re-renders, and never left equal to the order received.
function stableShuffle<T extends { id: string }>(items: T[], seed: string): T[] {
  const shuffled = items
    .map((item) => ({ item, key: hash32(`${seed}:${item.id}`) }))
    .sort((a, b) => a.key - b.key)
    .map((w) => w.item);
  if (shuffled.length > 1 && shuffled.every((item, i) => item.id === items[i]!.id)) {
    shuffled.push(shuffled.shift()!);
  }
  return shuffled;
}

// Option ids are opaque, so tiles are lettered by position.
const choiceLetter = (index: number) => String.fromCharCode(65 + index);

// Only generated questions have a hint of their own so far; no stored one does.
const hintText = (q: Question) => q.hint?.text ?? 'Read the question carefully. What does it ask you to find?';

// Pre-K (ages 3–5): picture choices with no A–D letters, read aloud as soon
// as the question appears.
const isPreK = (q: Question | null | undefined) => q?.gradeLevel === 'PK';

const pictureCount = (text: string) => (text.match(/\p{Extended_Pictographic}/gu) ?? []).length;
// Pre-K tiles, and picture choices at any grade, are sized to fit: a group of pictures keeps its
// rows of five at xl, a picture with its word ("🍌 banana") fits one line at 2xl, and a lone
// picture, letter or number is biggest.
const bigTileText = (text: string) => (pictureCount(text) > 2 ? 'text-xl' : /[a-z]{2,}/i.test(text) ? 'text-2xl' : 'text-4xl');

// A choice that is a group of pictures keeps each row of five whole, wrapping
// only between rows: emoji can break anywhere, which split fives across lines.
// The spaces between rows stay plain text, so the choice reads as written.
function pictureRows(text: string) {
  if (!/^[\p{Extended_Pictographic}\uFE0F ]+$/u.test(text) || !text.includes(' ')) return text;
  return text.split(' ').map((row, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="inline-block whitespace-nowrap mr-2">{row}</span>
    </Fragment>
  ));
}

// Emoji are pictures to count and compare, not words: speech would read
// "dog face dog face dog face" and do the counting for the child.
const withoutPictures = (text: string) =>
  text.replace(/\p{Extended_Pictographic}\uFE0F?|❓/gu, '').replace(/\s*·\s*/g, ' ').replace(/\s+/g, ' ').trim();

// A prompt's trailing pictures, at any grade, shown on their own lines under
// the words: one row per group ("·"-separated), or one row per five-frame row
// when counting, or a single row (a pattern). Null when there are none.
// Kindergarten counts this way as well as Pre-K.
function picturePrompt(text: string): { words: string; rows: string[] } | null {
  const m = /^(.*?[?.])\s+([\p{Extended_Pictographic}\uFE0F❓·\s]+)$/u.exec(text);
  if (!m) return null;
  const pics = m[2]!.trim();
  const count = (chunk: string) => (chunk.match(/\p{Extended_Pictographic}/gu) ?? []).length;
  const rows = pics.includes('·') ? pics.split(/\s*·\s*/) : pics.split(' ').some((c) => count(c) > 1) ? pics.split(' ') : [pics];
  return { words: m[1]!, rows };
}

// What "Read aloud" says: the prompt, then each choice exactly as shown on
// screen, in its on-screen order, then the hint if it's open. For Pre-K only
// the prompt: the choices are letters, numbers or pictures to find, and
// saying them would give the answer away. At other grades a choice that is
// only pictures isn't read either: "duck, duck, duck" would count for the child.
function spokenText(q: Question, hintShown: boolean): string {
  const parts = [withoutPictures(q.prompt.text)];
  if (isPreK(q)) {
    if (hintShown) parts.push(`Hint: ${hintText(q)}`);
    return parts.join(' ');
  }
  if (q.prompt.figure) parts.push(q.prompt.figure.description);
  const lettered = q.questionType === 'multiple_choice' || q.questionType === 'true_false';
  if (q.options?.length) {
    const said = q.options.map((o, i) => ({ i, text: withoutPictures(o.content.text) })).filter((o) => o.text);
    parts.push(...said.map(({ i, text }) => (lettered ? `${choiceLetter(i)}: ${text}.` : `${text}.`)));
  }
  if (q.items?.length) {
    parts.push('Put these in order.', ...stableShuffle(q.items, q.id).map((i) => `${i.content.text}.`));
  }
  if (q.leftItems?.length && q.rightItems?.length) {
    parts.push('Match each of these:', ...q.leftItems.map((l) => `${l.content.text}.`));
    parts.push('With one of these:', ...stableShuffle(q.rightItems, `${q.id}:right`).map((r) => `${r.content.text}.`));
  }
  if (q.questionType === 'fill_blank') parts.push('Type your answer in the box.');
  if (hintShown) parts.push(`Hint: ${hintText(q)}`);
  return parts.join(' ');
}

function Spinner() {
  return (
    <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
    </svg>
  );
}

// useSearchParams must be wrapped in Suspense for static export builds.
export default function SessionPage() {
  return (
    <Suspense
      fallback={
        <AppLayout>
          <div className="student-page dot-grid flex flex-col items-center justify-center min-h-[60vh] gap-5 -m-6 md:-m-10 p-6">
            <div className="w-20 h-20 rounded-2xl bg-white shadow-card-lg flex items-center justify-center animate-bounce-in">
              <span className="text-4xl">🚀</span>
            </div>
            <p className="font-nunito font-bold text-student-text text-lg">Loading your adventure…</p>
          </div>
        </AppLayout>
      }
    >
      <SessionPageInner />
    </Suspense>
  );
}

function SessionPageInner() {
  const searchParams = useSearchParams();
  const skillId = searchParams.get('id') ?? '';
  // Lazy initializer, not a plain default + effect-based setState: unlike
  // client-only data (cookies/localStorage), skillId comes from
  // useSearchParams(), which is already stable by the time this
  // component renders at all — that's exactly what the Suspense boundary
  // in the outer SessionPage is for. So the "no skill id" case can be
  // known synchronously from the very first render.
  const [phase, setPhase] = useState<Phase>(() =>
    skillId ? { name: 'loading' } : { name: 'error', message: 'No skill was specified for this session.' }
  );
  const [selected, setSelected] = useState<string>('');
  // multi_select/ordering/matching each need their own shape of "what has
  // the student picked so far" — a single string can't represent "several
  // options checked", "items placed in a guessed order", or "left-to-right
  // pairs drawn so far".
  const [multiSelected, setMultiSelected] = useState<string[]>([]);
  const [orderSelected, setOrderSelected] = useState<string[]>([]);
  const [matchPairs, setMatchPairs] = useState<Record<string, string>>({});
  const [matchLeftPicked, setMatchLeftPicked] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  // Opened at any point for this question, even if closed again before answering.
  const [hintUsed, setHintUsed] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [skillMeta, setSkillMeta] = useState<{ subject: string; gradeLevel: string } | null>(null);
  const [nextSkill, setNextSkill] = useState<Recommendation | null | undefined>(undefined);
  const [canSpeak, setCanSpeak] = useState(false);
  // On narrow screens a passage and its question take turns on screen. A new
  // passage opens on the passage; the next question about the same one opens
  // on the question.
  const [passageTab, setPassageTab] = useState<'passage' | 'question'>('passage');
  const startRequest = useRef<{ skillId: string; promise: ReturnType<typeof api.sessions.start> } | null>(null);

  // Browser-only check, kept out of the first render so it matches the
  // server-rendered HTML.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanSpeak('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
  }, []);

  // ── Start session on mount ────────────────────────────────────────────────
  useEffect(() => {
    if (!skillId) return; // already reflected in the initial phase state above

    let cancelled = false;

    // Reuse the in-flight (or already-settled) request for this skillId
    // instead of firing a second real POST /sessions — React Strict Mode
    // double-invokes this effect in dev, and each invocation still needs to
    // react to the result via its own `cancelled` flag, so the request
    // itself is deduped rather than skipped.
    if (startRequest.current?.skillId !== skillId) {
      startRequest.current = { skillId, promise: api.sessions.start(skillId) };
    }

    startRequest.current.promise
      .then((res) => {
        if (cancelled) return;
        setSkillMeta({ subject: res.firstQuestion.subject, gradeLevel: res.firstQuestion.gradeLevel });
        setPhase({
          name: 'answering',
          sessionId: res.session.id,
          question: res.firstQuestion,
          questionNum: 1,
          meshScore: res.currentMeshScore,
          skillName: res.skillName,
          xpTotal: 0,
          startedAt: Date.now(),
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setPhase({ name: 'error', message: err instanceof Error ? err.message : 'Failed to start session' });
      });
    return () => { cancelled = true; };
  }, [skillId]);

  // ── Fetch a recommended next skill once the session completes ────────────
  useEffect(() => {
    if (phase.name !== 'complete' || !skillMeta) return;
    let cancelled = false;
    getMe().then((me) => {
      if (cancelled || !me?.studentId) return;
      api.curriculum.recommendations(me.studentId, skillMeta.subject, skillMeta.gradeLevel)
        .then((recs) => {
          if (cancelled) return;
          setNextSkill(recs.find((r) => r.skillId !== skillId) ?? null);
        })
        .catch(() => { if (!cancelled) setNextSkill(null); });
    });
    return () => { cancelled = true; };
  }, [phase.name, skillMeta, skillId]);

  // ── Answer payload, shaped per question type ──────────────────────────────
  // The API accepts string | string[]; which shape a question needs depends
  // entirely on its type (see apps/api session.service.ts#evaluateAnswer).
  function isAnswerComplete(question: Question): boolean {
    if (question.questionType === 'multi_select') return multiSelected.length > 0;
    if (question.questionType === 'ordering') return orderSelected.length === (question.items?.length ?? 0);
    if (question.questionType === 'matching') return Object.keys(matchPairs).length === (question.leftItems?.length ?? 0);
    return selected.trim().length > 0;
  }
  function answerPayload(question: Question): string | string[] {
    if (question.questionType === 'multi_select') return multiSelected;
    if (question.questionType === 'ordering') return orderSelected;
    if (question.questionType === 'matching') return Object.entries(matchPairs).map(([l, r]) => `${l}:${r}`);
    return selected;
  }

  // ── Submit answer ─────────────────────────────────────────────────────────
  async function submitAnswer() {
    if (phase.name !== 'answering') return;
    if (!isAnswerComplete(phase.question)) return;

    const { sessionId, question, questionNum, meshScore, skillName, xpTotal, startedAt } = phase;
    const elapsed = Date.now() - startedAt;

    setSubmitError(null);
    setPhase({ name: 'submitting', sessionId, question, questionNum, meshScore, skillName, xpTotal, startedAt });

    try {
      const result = await api.sessions.submitAnswer(sessionId, question.id, answerPayload(question), elapsed, hintUsed);

      if (result.sessionComplete || !result.nextQuestion) {
        // finalStats.xpEarned is the authoritative session total (includes the
        // completion + mastery bonuses); the running per-question total does not.
        setPhase({
          name: 'complete',
          result,
          skillName,
          xpTotal: result.finalStats?.xpEarned ?? xpTotal + result.xpEarned,
        });
      } else {
        setPhase({ name: 'feedback', result, question, meshScoreBefore: meshScore, sessionId, questionNum, skillName, xpTotal: xpTotal + result.xpEarned });
      }
    } catch (err: unknown) {
      // The session has moved past this question (answered in another tab,
      // a lost response, or a deploy). Submitting again can never work;
      // reloading resumes at the question the session is waiting on.
      if (err instanceof ApiError && err.code === 'QUESTION_CLOSED') {
        window.location.reload();
        return;
      }
      // Revert to 'answering' with the same selection intact so the student
      // can just hit Submit again — but say so. A silent revert looks
      // identical to "nothing happened" from the student's seat.
      setPhase({ name: 'answering', sessionId, question, questionNum, meshScore, skillName, xpTotal, startedAt });
      setSubmitError(err instanceof Error ? err.message : 'Could not submit your answer. Please try again.');
      console.error('Submit failed:', err);
    }
  }

  // The correct-answer pop-up closes itself, so a student on a roll doesn't
  // have to stop and tap every time; the wrong-answer one waits for a tap so
  // the explanation actually gets read.
  // Touching, hovering or pressing a key on it holds it open for slow readers.
  const [holdCorrect, setHoldCorrect] = useState(false);
  useEffect(() => {
    if (phase.name !== 'feedback' || !phase.result.isCorrect || holdCorrect) return;
    const timer = setTimeout(() => nextQuestion(), 3000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, holdCorrect]);

  // ── Advance to next question after feedback ───────────────────────────────
  function nextQuestion() {
    if (phase.name !== 'feedback') return;
    const { result, sessionId, questionNum, skillName, xpTotal } = phase;
    setSelected('');
    setMultiSelected([]);
    setOrderSelected([]);
    setMatchPairs({});
    setMatchLeftPicked(null);
    setShowHint(false);
    setHintUsed(false);
    setHoldCorrect(false);
    const samePassage = !!result.nextQuestion?.passage && result.nextQuestion.passage.id === phase.question.passage?.id;
    setPassageTab(samePassage ? 'question' : 'passage');
    setPhase({
      name: 'answering',
      sessionId,
      question: result.nextQuestion!,
      questionNum: questionNum + 1,
      meshScore: result.meshScore,
      skillName,
      xpTotal,
      startedAt: Date.now(),
    });
  }

  const questionNum = phase.name === 'answering' || phase.name === 'submitting' || phase.name === 'feedback'
    ? phase.questionNum : 0;
  // After a wrong answer the chip holds its pre-answer value while the
  // explanation is up, so the moment of the mistake is about learning, not
  // a falling number. It updates with the next question.
  const meshScore = phase.name === 'answering' || phase.name === 'submitting'
    ? phase.meshScore
    : phase.name === 'feedback'
      ? (phase.result.isCorrect ? phase.result.meshScore : phase.meshScoreBefore)
      : 0;
  const isSubmitting = phase.name === 'submitting';
  const isFeedback   = phase.name === 'feedback';
  const feedbackResult = isFeedback ? phase.result : null;
  // Kept through 'feedback' so the answered question and its options stay on
  // screen (read-only) beside the explanation instead of the card vanishing.
  const activeQuestion: Question | null =
    phase.name === 'answering' || phase.name === 'submitting' || phase.name === 'feedback' ? phase.question : null;
  const isMultiChoice = activeQuestion?.questionType === 'multiple_choice' || activeQuestion?.questionType === 'true_false';
  const isMultiSelect = activeQuestion?.questionType === 'multi_select';
  const isOrdering = activeQuestion?.questionType === 'ordering';
  const isMatching = activeQuestion?.questionType === 'matching';
  const canSubmit = phase.name === 'answering' && isAnswerComplete(phase.question);
  const passage = activeQuestion?.passage;
  const evidence = passage && feedbackResult ? citedParagraphs(feedbackResult.explanation.text, passage) : [];
  // The dialog quotes one or two paragraphs. An explanation citing more
  // already sums them up, and the passage still marks them all.
  const quoted = evidence.length <= 2 ? evidence : [];
  const showQuestion = !passage || passageTab === 'question';

  const orderingPalette = useMemo(() => {
    if (!isOrdering || !activeQuestion?.items) return [];
    return stableShuffle(activeQuestion.items, activeQuestion.id).filter((item) => !orderSelected.includes(item.id));
  }, [isOrdering, activeQuestion?.id, activeQuestion?.items, orderSelected]);
  const matchingRightOptions = useMemo(() => {
    if (!isMatching || !activeQuestion?.rightItems) return [];
    return stableShuffle(activeQuestion.rightItems, activeQuestion.id + ':right');
  }, [isMatching, activeQuestion?.id, activeQuestion?.rightItems]);

  // Stop talking when the question changes or the student leaves.
  const activeQuestionId = activeQuestion?.id;
  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, [activeQuestionId]);

  function toggleHint() {
    // Speech already under way would say the hint is open (or not) when it isn't.
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (!showHint) setHintUsed(true);
    setShowHint(!showHint);
  }

  function readAloud(question: Question) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spokenText(question, showHint));
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  // Pre-K children mostly can't read yet, so each question speaks itself once.
  const preK = isPreK(activeQuestion);
  const promptPictures = activeQuestion ? picturePrompt(activeQuestion.prompt.text) : null;
  const pictureChoices = !!activeQuestion?.options?.some((o) => pictureCount(o.content.text) > 0);
  useEffect(() => {
    if (preK && canSpeak && activeQuestion) readAloud(activeQuestion);
    // Once per question; reading the hint state again would repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuestionId, preK, canSpeak]);

  // Progress is shown relative to 20 max questions, but sessions can end early.
  const MAX_QUESTIONS = 20;
  const progress = Math.round((questionNum / MAX_QUESTIONS) * 100);

  const skillName = phase.name === 'answering' || phase.name === 'submitting' || phase.name === 'feedback'
    ? phase.skillName : '';

  // ── LOADING ───────────────────────────────────────────────────────────────
  if (phase.name === 'loading') {
    return (
      <AppLayout>
        <div className="student-page dot-grid flex flex-col items-center justify-center min-h-[60vh] gap-5 -m-6 md:-m-10 p-6">
          <div className="w-20 h-20 rounded-2xl bg-white shadow-card-lg flex items-center justify-center animate-bounce-in">
            <span className="text-4xl">🚀</span>
          </div>
          <p className="font-nunito font-bold text-student-text text-lg">Loading your adventure…</p>
        </div>
      </AppLayout>
    );
  }

  // ── ERROR ─────────────────────────────────────────────────────────────────
  if (phase.name === 'error') {
    return (
      <AppLayout>
        <div className="student-page dot-grid flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center -m-6 md:-m-10 p-8">
          <div className="w-20 h-20 rounded-2xl bg-danger-light flex items-center justify-center">
            <span className="text-4xl">😕</span>
          </div>
          <h2 className="font-nunito font-extrabold text-2xl text-student-text">Could not start session</h2>
          <p className="font-nunito text-student-muted">{phase.message}</p>
          <button
            onClick={() => window.history.back()}
            className="s-btn-primary max-w-xs"
          >
            ← Go Back
          </button>
        </div>
      </AppLayout>
    );
  }

  // ── COMPLETE ──────────────────────────────────────────────────────────────
  if (phase.name === 'complete') {
    const { result, skillName: sName, xpTotal } = phase;
    const stats = result.finalStats;
    const accuracy = stats ? Math.round(stats.accuracy * 100) : 0;
    // Accuracy used to always render as a green checkmark, even at 0% —
    // misleadingly celebrating a rough session. Tier it instead, and keep
    // the low tier encouraging (violet "still growing") rather than a red
    // "failure" treatment, since this is a kids' learning app.
    const accuracyStyle = accuracy >= 80
      ? { emoji: '✅', bg: 'bg-success-light', border: 'border-success-border', color: 'text-success-text' }
      : accuracy >= 50
      ? { emoji: '💪', bg: 'bg-xp-light', border: 'border-xp-border', color: 'text-[#92400E]' }
      : { emoji: '🌱', bg: 'bg-[color-mix(in_srgb,var(--s-primary)_12%,white)]', border: 'border-[color-mix(in_srgb,var(--s-primary)_35%,white)]', color: 'text-[color-mix(in_srgb,var(--s-primary)_75%,black)]' };
    return (
      <AppLayout>
        {/* The last answer of a session ends in a celebration. */}
        <Confetti />
        <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-6 md:p-10 flex items-start justify-center">
          <div className="max-w-md w-full mx-auto py-10 flex flex-col items-center gap-8 text-center animate-slide-up">

            {/* Trophy */}
            <div className="w-28 h-28 rounded-3xl bg-xp-light border-2 border-xp-border flex items-center justify-center shadow-card-lg">
              <span className="text-6xl">🏆</span>
            </div>

            <div>
              <h1 className="font-nunito font-extrabold text-4xl text-student-text mb-2">Session Complete!</h1>
              <p className="font-nunito text-student-muted font-semibold">{sName}</p>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3 w-full">
              {[
                { emoji: '🎯', label: 'Mastery', value: String(result.meshScore), bg: 'bg-[color-mix(in_srgb,var(--s-primary)_12%,white)]', border: 'border-[color-mix(in_srgb,var(--s-primary)_35%,white)]', color: 'text-[color-mix(in_srgb,var(--s-primary)_75%,black)]' },
                { label: 'Accuracy', value: `${accuracy}%`, ...accuracyStyle },
                { emoji: '⚡', label: 'XP Earned',  value: `+${xpTotal}`,            bg: 'bg-xp-light',     border: 'border-xp-border',    color: 'text-[#92400E]' },
              ].map(({ emoji, label, value, bg, border, color }) => (
                <div key={label} className={`${bg} border ${border} rounded-2xl p-4`}>
                  <p className="text-2xl mb-1">{emoji}</p>
                  <p className={`font-nunito font-extrabold text-2xl ${color}`}>{value}</p>
                  <p className="font-nunito text-xs text-student-muted font-semibold mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            {/* Detail card */}
            {stats && (
              <div className="s-card w-full p-5 text-left space-y-3">
                {[
                  { label: 'Questions answered', value: stats.questionsAnswered },
                  { label: 'Correct',            value: stats.correctCount },
                  ...(stats.meshScoreChange > 0 ? [{ label: 'Mastery gained', value: `+${stats.meshScoreChange}` }] : []),
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="font-nunito text-sm text-student-muted font-semibold">{label}</span>
                    <span className="font-nunito text-sm font-extrabold text-student-text">{value}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Action buttons */}
            <div className="w-full space-y-3">
              {nextSkill && (
                <a
                  href={`/session?id=${nextSkill.skillId}`}
                  className="s-btn-primary w-full no-underline text-center block"
                >
                  Next: {nextSkill.skillName} →
                </a>
              )}
              <div className="flex gap-3 w-full">
                <Link
                  href="/subjects"
                  className="flex-1 s-btn-secondary no-underline text-center"
                >
                  ← Subjects
                </Link>
                <a
                  href={`/session?id=${skillId}`}
                  className={`flex-1 no-underline text-center ${nextSkill ? 's-btn-secondary' : 's-btn-primary'}`}
                >
                  Practice Again
                </a>
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  // ── ANSWERING / SUBMITTING / FEEDBACK ─────────────────────────────────────
  const assistantMessage =
    activeQuestion?.difficultyTier === 'hard'   ? '"A challenge! Take it one step at a time."'
    : activeQuestion?.difficultyTier === 'easy' ? '"You\'ve got this one! I believe in you! 😊"'
    : '"Take your time. Read it through twice!"';

  return (
    // Focus mode: no app nav while answering. Exit below is the way out;
    // every answer is already saved, so leaving loses nothing.
    <AppLayout focus>
      {/* Full-page student bg */}
      <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-4 md:p-8">
        <div className={`${passage ? 'max-w-6xl' : 'max-w-2xl'} mx-auto space-y-5 py-4`}>

          {/* ── Top bar: exit + skill name + mastery ── */}
          <div className="flex items-center justify-between gap-3">
            {/* Not while an answer is in flight: leaving then could drop it. */}
            <Link
              href="/dashboard"
              aria-label="Exit practice (your answers are saved)"
              aria-disabled={isSubmitting}
              onClick={(e) => { if (isSubmitting) e.preventDefault(); }}
              className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white border-2 border-student-border font-nunito font-bold text-sm text-student-text hover:border-[var(--s-primary)] transition-colors shrink-0 ${isSubmitting ? 'cursor-not-allowed' : ''}`}
            >
              <span aria-hidden="true">✕</span> Exit
            </Link>
            <h1 className="skill-pill progress font-nunito truncate">📚 {skillName}</h1>
            <span className="inline-flex items-center gap-1.5 bg-[color-mix(in_srgb,var(--s-primary)_12%,white)] border border-[color-mix(in_srgb,var(--s-primary)_35%,white)] text-[color-mix(in_srgb,var(--s-primary)_75%,black)] rounded-full px-3 py-1 text-sm font-nunito font-bold shrink-0">
              <span aria-hidden="true">🎯</span> Mastery {meshScore}
            </span>
          </div>

          {/* ── Progress bar ── */}
          <div className="s-card p-4 space-y-2">
            <div className="flex justify-between text-xs font-nunito font-bold text-student-muted">
              <span>Question {questionNum}</span>
              <span>Up to {MAX_QUESTIONS} questions</span>
            </div>
            <div className="session-progress-track">
              <div
                className="session-progress-fill"
                style={{ width: `${Math.max(progress, 3)}%` }}
              />
            </div>
          </div>

          {passage && (
            <div className="flex gap-2 lg:hidden" role="group" aria-label="Show the passage or the question">
              {(['passage', 'question'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={passageTab === tab}
                  onClick={() => setPassageTab(tab)}
                  className={`flex-1 min-h-[48px] rounded-2xl border-2 font-nunito font-bold text-sm transition-colors ${
                    passageTab === tab
                      ? 'bg-[var(--s-primary)] border-[var(--s-primary)] text-white'
                      : 'bg-white border-student-border text-student-text hover:border-[var(--s-primary)]'
                  }`}
                >
                  {tab === 'passage' ? (
                    <><span aria-hidden="true">📖</span> Passage</>
                  ) : (
                    <>Question {activeQuestion?.passageOrder ?? 1} of {passage.questionCount}</>
                  )}
                </button>
              ))}
            </div>
          )}

          <div className={passage ? 'lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start' : ''}>
          {passage && (
            <div className={`${passageTab === 'passage' ? '' : 'hidden'} lg:block lg:sticky lg:top-4 space-y-4`}>
              <PassagePanel
                passage={passage}
                evidence={evidence}
                canSpeak={canSpeak}
                large={['K', '1', '2', '3'].includes(activeQuestion?.gradeLevel ?? '')}
              />
              {/* Wrapped: .s-btn-primary's unlayered display would beat lg:hidden on the button itself. */}
              <div className="lg:hidden">
                <button type="button" onClick={() => setPassageTab('question')} className="s-btn-primary w-full">
                  Go to the question →
                </button>
              </div>
            </div>
          )}

          <div className={`space-y-5 ${showQuestion ? '' : 'hidden lg:block'}`}>
          {/* ── Assistant avatar + message ── */}
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[color-mix(in_srgb,var(--s-primary)_12%,white)] border-2 border-[color-mix(in_srgb,var(--s-primary)_35%,white)] flex items-center justify-center text-3xl shrink-0 shadow-card">
              🤖
            </div>
            <div className="s-card-alt px-4 py-3 text-sm font-nunito text-student-text italic leading-relaxed flex-1">
              {assistantMessage}
            </div>
          </div>

          {/* ── Question card ── */}
          {activeQuestion && (
            <div className="s-card p-6 md:p-8 space-y-6 shadow-card-lg">
              {passage && (
                <p className="font-nunito font-bold text-sm text-student-muted">
                  Question {activeQuestion.passageOrder ?? 1} of {passage.questionCount} about this passage
                </p>
              )}
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
                <h2 className="font-nunito font-extrabold text-2xl md:text-3xl text-student-text leading-snug">
                  {promptPictures ? promptPictures.words : activeQuestion.prompt.text}
                </h2>
                {canSpeak && (
                  <button
                    type="button"
                    onClick={() => readAloud(activeQuestion)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-white border-2 border-student-border font-nunito font-bold text-sm text-student-text hover:border-[var(--s-primary)] transition-colors shrink-0"
                  >
                    <span aria-hidden="true">🔊</span> Read aloud
                  </button>
                )}
              </div>

              {promptPictures && (
                <div data-testid="prompt-pictures" className="space-y-2 text-4xl leading-snug">
                  {promptPictures.rows.map((row, i) => (
                    <p key={i}>{row}</p>
                  ))}
                </div>
              )}

              {activeQuestion.prompt.figure && (
                <div className="flex justify-center">
                  <QuestionFigure figure={activeQuestion.prompt.figure} />
                </div>
              )}

              {/* Multiple choice tiles */}
              {isMultiChoice && activeQuestion.options && (
                <div className={`grid gap-3 ${preK ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`} role="group" aria-label="Answer choices">
                  {activeQuestion.options.map((opt, i) => (
                    <button
                      key={opt.id}
                      aria-pressed={selected === opt.id}
                      onClick={() => phase.name === 'answering' && setSelected(opt.id)}
                      disabled={phase.name !== 'answering'}
                      className={`answer-tile w-full font-nunito font-bold ${
                        preK
                          ? `min-h-[5.5rem] px-3 py-4 text-center leading-snug ${bigTileText(opt.content.text)}`
                          : pictureChoices
                            ? `min-h-[5.5rem] text-left px-4 py-4 leading-snug ${bigTileText(opt.content.text)}`
                            : 'text-left px-5 py-4 text-base'
                      } ${selected === opt.id ? 'selected' : ''}`}
                    >
                      {/* Pre-K tiles have no A–D: "Find the letter B" would collide with them. */}
                      {!preK && (
                        <span className="text-student-muted font-extrabold mr-2 text-xs uppercase">
                          {choiceLetter(i)}.
                        </span>
                      )}
                      <span className="text-student-text">{preK ? opt.content.text : pictureRows(opt.content.text)}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Multi-select tiles — several options can be correct, so
                  clicking toggles membership instead of replacing the pick. */}
              {isMultiSelect && activeQuestion.options && (
                <div className="space-y-3" data-testid="multi-select-group">
                  <p className="font-nunito text-xs font-bold text-student-muted uppercase tracking-wide">
                    Select all that apply
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Select all that apply">
                    {activeQuestion.options.map((opt) => {
                      const checked = multiSelected.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          aria-pressed={checked}
                          onClick={() =>
                            phase.name === 'answering' &&
                            setMultiSelected((prev) =>
                              prev.includes(opt.id) ? prev.filter((id) => id !== opt.id) : [...prev, opt.id]
                            )
                          }
                          disabled={phase.name !== 'answering'}
                          className={`answer-tile w-full text-left px-5 py-4 font-nunito font-bold text-base flex items-center gap-3 ${
                            checked ? 'selected' : ''
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center text-xs ${
                              checked ? 'bg-[var(--s-primary)] border-[var(--s-primary)] text-white' : 'border-student-border'
                            }`}
                          >
                            {checked ? '✓' : ''}
                          </span>
                          <span className="text-student-text">{opt.content.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Ordering — click palette items to build a guessed sequence;
                  click a picked item to send it back to the palette. Palette
                  display order is shuffled (see stableShuffle above). */}
              {isOrdering && activeQuestion.items && (
                <div className="space-y-4" data-testid="ordering-group">
                  <div>
                    <p className="font-nunito text-xs font-bold text-student-muted uppercase tracking-wide mb-2">
                      Your order (pick one to take it back)
                    </p>
                    <div className="flex flex-col gap-2 min-h-[3rem]" data-testid="ordering-picked" role="group" aria-label="Your order">
                      {orderSelected.length === 0 && (
                        <p className="font-nunito text-sm text-student-muted italic">Pick the items below in the order they go.</p>
                      )}
                      {orderSelected.map((id, i) => {
                        const item = activeQuestion.items!.find((it) => it.id === id)!;
                        return (
                          <button
                            key={id}
                            aria-label={`${i + 1}. ${item.content.text} (remove from order)`}
                            onClick={() =>
                              phase.name === 'answering' && setOrderSelected((prev) => prev.filter((x) => x !== id))
                            }
                            disabled={phase.name !== 'answering'}
                            className="answer-tile selected w-full text-left px-5 py-3 font-nunito font-bold text-base flex items-center gap-3"
                          >
                            <span className="text-student-muted font-extrabold text-xs shrink-0">{i + 1}.</span>
                            <span className="text-student-text">{item.content.text}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="ordering-palette" role="group" aria-label="Items to put in order">
                    {orderingPalette.map((item) => (
                      <button
                        key={item.id}
                        onClick={() =>
                          phase.name === 'answering' && setOrderSelected((prev) => [...prev, item.id])
                        }
                        disabled={phase.name !== 'answering'}
                        className="answer-tile w-full text-left px-5 py-4 font-nunito font-bold text-base"
                      >
                        <span className="text-student-text">{item.content.text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Matching — pick a left item, then pick its match on the
                  right; the right column's display order is shuffled
                  independently of the left so the pairing isn't given away. */}
              {isMatching && activeQuestion.leftItems && activeQuestion.rightItems && (
                <div className="grid grid-cols-2 gap-4" data-testid="matching-group">
                  <div className="space-y-2" data-testid="matching-left" role="group" aria-label="Pick an item, then its match">
                    {activeQuestion.leftItems.map((left) => {
                      const matchedRightId = matchPairs[left.id];
                      const matchedRight = matchedRightId
                        ? activeQuestion.rightItems!.find((r) => r.id === matchedRightId)
                        : null;
                      return (
                        <button
                          key={left.id}
                          aria-pressed={matchLeftPicked === left.id}
                          onClick={() =>
                            phase.name === 'answering' &&
                            setMatchLeftPicked(matchLeftPicked === left.id ? null : left.id)
                          }
                          disabled={phase.name !== 'answering'}
                          className={`answer-tile w-full text-left px-4 py-3 font-nunito font-bold text-sm ${
                            matchLeftPicked === left.id ? 'selected' : ''
                          }`}
                        >
                          <span className="text-student-text block">{left.content.text}</span>
                          {matchedRight && (
                            <span className="text-xs text-student-muted block mt-1">→ {matchedRight.content.text}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="space-y-2" data-testid="matching-right" role="group" aria-label="Matches">
                    {matchingRightOptions.map((right) => {
                      const usedRightIds = Object.values(matchPairs);
                      const isUsed = usedRightIds.includes(right.id);
                      return (
                        <button
                          key={right.id}
                          onClick={() => {
                            if (phase.name !== 'answering' || !matchLeftPicked || isUsed) return;
                            setMatchPairs((prev) => ({ ...prev, [matchLeftPicked]: right.id }));
                            setMatchLeftPicked(null);
                          }}
                          disabled={phase.name !== 'answering' || isUsed || !matchLeftPicked}
                          className={`answer-tile w-full text-left px-4 py-3 font-nunito font-bold text-sm ${
                            isUsed ? 'opacity-40' : ''
                          }`}
                        >
                          <span className="text-student-text">{right.content.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Free-response input */}
              {activeQuestion.questionType === 'fill_blank' && (
                <input
                  type="text"
                  value={selected}
                  onChange={(e) => phase.name === 'answering' && setSelected(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && canSubmit && submitAnswer()}
                  disabled={phase.name !== 'answering'}
                  placeholder="Type your answer…"
                  aria-label="Your answer"
                  className="w-full bg-student-surface border-2 border-student-border rounded-xl px-5 py-4 font-nunito font-bold text-xl text-student-text placeholder:text-student-muted focus:outline-none focus:border-[var(--s-primary)] focus:shadow-answer-selected transition-all"
                />
              )}
            </div>
          )}

          {/* ── Hint and action bar ── */}
          <div>
            {/* Next to the button that opens it, so it never opens off-screen
                above a long question; always present, so screen readers
                announce it when it appears. */}
            <div id="question-hint" aria-live="polite">
              {showHint && activeQuestion && (
                <div className="mb-3 bg-hint-light border-2 border-hint-border rounded-xl px-4 py-3 font-nunito">
                  <p className="font-bold text-hint text-xs mb-1">
                    <span aria-hidden="true">💡</span> Hint
                  </p>
                  <p className="text-student-text text-base">{hintText(activeQuestion)}</p>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-expanded={showHint}
                aria-controls="question-hint"
                onClick={toggleHint}
                className={`flex items-center gap-2 font-nunito font-bold text-sm px-4 py-3 rounded-xl border-2 transition-all ${
                  showHint
                    ? 'bg-hint-light border-hint-border text-hint'
                    : 'bg-white border-student-border text-student-muted hover:border-hint-border hover:text-hint'
                }`}
              >
                <span aria-hidden="true">💡</span> {showHint ? 'Hide hint' : 'Hint'}
              </button>

              <button
                onClick={submitAnswer}
                disabled={!canSubmit}
                className="s-btn-primary flex-1"
              >
                {isSubmitting ? (
                  <><Spinner /> Checking…</>
                ) : (
                  <>Submit Answer →</>
                )}
              </button>
            </div>
          </div>

          {submitError && (
            <div className="flex items-center justify-between gap-3 bg-danger-light border-2 border-danger-border rounded-xl px-4 py-3 animate-slide-up">
              <p className="font-nunito text-sm font-semibold text-danger-text">⚠️ {submitError}</p>
              <button
                onClick={submitAnswer}
                className="font-nunito text-sm font-extrabold text-danger-text underline shrink-0"
              >
                Try again
              </button>
            </div>
          )}
          </div>
          </div>

        </div>
      </div>

      {/* Always mounted, so screen readers announce each result as it appears. */}
      <p className="sr-only" role="status" aria-live="polite">
        {feedbackResult
          ? `${feedbackResult.isCorrect ? 'Correct!' : 'Not quite.'} ${feedbackResult.explanation.text}`
          : phase.name === 'answering' && passage && activeQuestion?.passageOrder === 1
            ? `New passage: ${passage.title}.`
            : ''}
      </p>

      {/* ── Wrong-answer modal ──
          Portaled to document.body: AppLayout's <main> has its own
          `position: relative; z-index: 10`, which creates a stacking
          context. A `fixed` descendant's z-index only competes *within*
          that context, so no z-index on this modal could ever outrank
          BottomNav (a sibling of <main>, fixed z-50 at the root level) —
          it would silently eat taps on "Next Question" on mobile, where
          the modal is bottom-aligned (items-end) into the same screen
          region as the nav bar. The portal escapes <main> entirely.
          Waits for a tap (the correct-answer pop-up below closes itself) so
          the explanation actually gets read before moving on. */}
      {isFeedback && feedbackResult && !feedbackResult.isCorrect && typeof document !== 'undefined' && createPortal(
        // No blur: the answered question stays readable behind the dialog.
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/30 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wrong-answer-title"
            aria-describedby="wrong-answer-explanation"
            className="s-card w-full max-w-sm mx-auto max-h-[calc(100dvh-2rem)] overflow-y-auto p-7 text-center border-2 animate-bounce-in border-danger-border bg-danger-light"
          >

            {/* Result icon */}
            <div className="text-7xl mb-3 animate-bounce-in" aria-hidden="true">💪</div>

            <h3 id="wrong-answer-title" className="font-nunito font-extrabold text-2xl text-student-text mb-1">Not quite!</h3>
            <p className="font-nunito text-sm font-bold text-student-text mb-2">Mistakes help you learn. Here&apos;s how it works:</p>

            <p id="wrong-answer-explanation" className="font-nunito text-sm text-student-muted leading-relaxed mb-4">
              {breakAfterOperators(feedbackResult.explanation.text)}
            </p>
            {passage && quoted.length > 0 && (
              <div data-testid="evidence" className="text-left bg-white/80 rounded-xl px-4 py-3 mb-4 space-y-2">
                {quoted.map((n) => (
                  <p key={n} className="font-nunito text-sm text-student-text leading-relaxed">
                    <span className="font-extrabold">{sectionWord(passage)} {n}: </span>
                    <span className={passage.kind === 'poem' ? 'whitespace-pre-line' : ''}>{passage.paragraphs[n - 1]}</span>
                  </p>
                ))}
              </div>
            )}

            {/* XP and any mastery gain. A drop isn't shown: a young student
                losing points on screen reads as punishment, not feedback. */}
            {(feedbackResult.xpEarned > 0 || feedbackResult.meshScoreDelta > 0) && (
              <div className="flex items-center justify-center gap-2 flex-wrap mb-5">
                {feedbackResult.xpEarned > 0 && (
                  <span className="xp-pill">⚡ +{feedbackResult.xpEarned} XP</span>
                )}
                {feedbackResult.meshScoreDelta > 0 && (
                  <span className="score-delta positive">🎯 +{feedbackResult.meshScoreDelta} mastery</span>
                )}
              </div>
            )}

            <button
              onClick={nextQuestion}
              // The only control in the dialog: focus it, and keep Tab from leaving it.
              autoFocus
              onKeyDown={(e) => e.key === 'Tab' && e.preventDefault()}
              className="s-btn-primary"
            >
              {feedbackResult.nextQuestion ? 'Next Question →' : 'See Results 🏆'}
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* ── Correct-answer pop-up ──
          Same card as the wrong-answer one, in green, portaled for the same
          stacking reason. Closes itself after 3s unless held open (see the
          effect above); Next skips the wait. */}
      {isFeedback && feedbackResult?.isCorrect && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/30 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="correct-answer-title"
            aria-describedby="correct-answer-explanation"
            // Move, not enter: the card can open under a pointer that just
            // tapped Submit, and that alone shouldn't hold it open. Nor should
            // the move Chrome sends with no movement when the page scrolls
            // under a still pointer.
            onPointerMove={(e) => {
              if (e.movementX || e.movementY) setHoldCorrect(true);
            }}
            onPointerDown={() => setHoldCorrect(true)}
            // Not .s-card: its unlayered background beats bg-* utilities, so the card came out white.
            className="w-full max-w-sm mx-auto max-h-[calc(100dvh-2rem)] overflow-y-auto p-7 text-center rounded-[1.25rem] shadow-card-lg border-2 animate-bounce-in border-success-border bg-success-light"
          >
            <div className="text-7xl mb-3 animate-bounce-in" aria-hidden="true">🎉</div>

            <h3 id="correct-answer-title" className="font-nunito font-extrabold text-2xl text-student-text mb-2">Correct!</h3>

            <p id="correct-answer-explanation" className="font-nunito text-sm text-student-muted leading-relaxed mb-4">
              {breakAfterOperators(feedbackResult.explanation.text)}
            </p>
            {passage && quoted.length > 0 && (
              <div data-testid="evidence" className="text-left bg-white/80 rounded-xl px-4 py-3 mb-4 space-y-2">
                {quoted.map((n) => (
                  <p key={n} className="font-nunito text-sm text-student-text leading-relaxed">
                    <span className="font-extrabold">{sectionWord(passage)} {n}: </span>
                    <span className={passage.kind === 'poem' ? 'whitespace-pre-line' : ''}>{passage.paragraphs[n - 1]}</span>
                  </p>
                ))}
              </div>
            )}

            {(feedbackResult.xpEarned > 0 || feedbackResult.meshScoreDelta > 0) && (
              <div className="flex items-center justify-center gap-2 flex-wrap mb-5">
                {feedbackResult.xpEarned > 0 && (
                  <span className="xp-pill">⚡ +{feedbackResult.xpEarned} XP</span>
                )}
                {feedbackResult.meshScoreDelta > 0 && (
                  <span className="score-delta positive">🎯 +{feedbackResult.meshScoreDelta} mastery</span>
                )}
              </div>
            )}

            <button
              onClick={nextQuestion}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Tab') e.preventDefault();
                else if (e.key !== 'Enter' && e.key !== ' ') setHoldCorrect(true);
              }}
              className="s-btn-primary"
            >
              Next Question →
            </button>
          </div>
        </div>,
        document.body
      )}
    </AppLayout>
  );
}
