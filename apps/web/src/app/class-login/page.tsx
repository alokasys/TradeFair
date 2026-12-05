'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api, ApiError, type ClassLoginRoster } from '@/lib/api';
import { setAccessToken, setDisplayName } from '@/lib/auth';

// The device remembers its class, so after the teacher's first setup a
// student only taps their name and pictures.
const CLASS_CODE_KEY = 'mindmesh_class_code';

const AVATAR_EMOJI: Record<string, string> = {
  cat: '🐱', dog: '🐶', fox: '🦊', owl: '🦉', bear: '🐻', panda: '🐼', rabbit: '🐰', lion: '🦁',
};
const avatarEmoji = (avatarId: string) =>
  Object.entries(AVATAR_EMOJI).find(([key]) => avatarId.includes(key))?.[1] ?? '⭐';

type Step = 'code' | 'name' | 'pictures';

// The browser's default ring measured 2.6:1 against the picture tiles here;
// white offset onto the page background is 19.7:1.
const FOCUS = 'focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white';

const CODE_NOT_FOUND ="We couldn't find that class code. Check it with your teacher.";
const CODE_CHANGED = 'Your class code has changed. Ask your teacher for the new one.';

function readSavedCode(): string {
  try {
    return localStorage.getItem(CLASS_CODE_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveCode(code: string | null) {
  try {
    if (code) localStorage.setItem(CLASS_CODE_KEY, code);
    else localStorage.removeItem(CLASS_CODE_KEY);
  } catch {
    // Private mode or blocked storage: the class just isn't remembered.
  }
}

function SpeakButton({ text }: { text: string }) {
  const [canSpeak, setCanSpeak] = useState(false);
  useEffect(() => {
    const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanSpeak(supported);
    // Stop this step's prompt when the step goes away, so it doesn't talk over the next one.
    return () => {
      if (supported) window.speechSynthesis.cancel();
    };
  }, []);
  if (!canSpeak) return null;
  return (
    <button
      type="button"
      onClick={() => {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
      }}
      className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white/10 border border-white/25 text-white font-semibold text-sm hover:bg-white/20 ${FOCUS}`}
    >
      <span aria-hidden="true">🔊</span> Read aloud
    </button>
  );
}

export default function ClassLoginPage() {
  const [step, setStep] = useState<Step>('code');
  const [code, setCode] = useState('');
  const [roster, setRoster] = useState<ClassLoginRoster | null>(null);
  const [student, setStudent] = useState<ClassLoginRoster['students'][number] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);

  // Each step replaces the button that was just pressed, so move focus to
  // the new step's heading instead of letting it fall back to <body>.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    headingRef.current?.focus();
  }, [step]);

  async function loadRoster(rawCode: string) {
    setError('');
    setBusy(true);
    try {
      const result = await api.auth.classLoginRoster(rawCode);
      saveCode(rawCode.replace(/\s+/g, '').toUpperCase());
      setRoster(result);
      setStep('name');
    } catch (err) {
      // Forget the saved code only when it is really wrong: a rate limit or a
      // server hiccup must not make the teacher retype it on every device.
      const wrongCode = err instanceof ApiError && (err.code === 'CLASS_CODE_NOT_FOUND' || err.status === 400);
      if (wrongCode) saveCode(null);
      setStep('code');
      setError(wrongCode ? CODE_NOT_FOUND : "We couldn't open your class just now. Tap Next to try again.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const saved = readSavedCode();
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCode(saved);
      void loadRoster(saved);
    }
  }, []);

  function chooseStudent(s: ClassLoginRoster['students'][number]) {
    setStudent(s);
    setPicked([]);
    setError('');
    setLocked(false);
    setStep('pictures');
  }

  async function pickPicture(id: string) {
    if (busy || locked || !student || picked.includes(id)) return;
    const next = [...picked, id];
    setPicked(next);
    if (next.length < 2) return;
    setBusy(true);
    setError('');
    try {
      const { accessToken } = await api.auth.classLogin(code, student.studentId, next);
      if (accessToken) setAccessToken(accessToken);
      setDisplayName(student.displayName);
      window.location.assign('/dashboard');
    } catch (err) {
      setPicked([]);
      setBusy(false);
      if (err instanceof ApiError && err.code === 'CLASS_CODE_NOT_FOUND') {
        saveCode(null);
        setRoster(null);
        setStudent(null);
        setStep('code');
        setError(CODE_CHANGED);
        return;
      }
      setLocked(err instanceof ApiError && err.code === 'PICTURE_LOGIN_LOCKED');
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again!');
    }
  }

  function backToNames() {
    if (busy) return;
    setStudent(null);
    setPicked([]);
    setError('');
    setLocked(false);
    setStep('name');
  }

  const pictureById = (id: string) => roster?.pictures.find((p) => p.id === id);

  return (
    <main id="main-content" className="min-h-screen bg-[#0a091a] text-white px-4 py-8 flex justify-center">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold text-xl">CogniMesh</span>
          <Link href="/login" className={`inline-flex items-center min-h-[44px] text-sm text-white/70 underline underline-offset-4 hover:text-white rounded ${FOCUS}`}>
            Sign in with email instead
          </Link>
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {step === 'pictures' && picked.length === 1 ? `First picture: ${pictureById(picked[0]!)?.label}. Now pick your second picture.` : ''}
        </p>

        <div role="alert">
          {error && (
            <p className="rounded-2xl bg-red-500/15 border-2 border-red-400/60 px-4 py-3 text-base font-semibold text-white">
              {error}
            </p>
          )}
        </div>

        {step === 'code' && (
          <form
            onSubmit={(e) => { e.preventDefault(); if (!busy && code.trim()) void loadRoster(code); }}
            className="space-y-5 rounded-3xl bg-white/5 border border-white/15 p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold focus:outline-none">Type your class code</h1>
              <SpeakButton text="Type your class code. Your teacher has it." />
            </div>
            <p className="text-white/70">Your teacher has it. You only need it once on this device.</p>
            <label htmlFor="class-code" className="sr-only">Class code</label>
            <input
              id="class-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              className="w-full rounded-2xl bg-white text-[#1e1b4b] text-4xl font-mono font-bold tracking-[0.3em] text-center px-4 py-4 focus:outline-none focus:ring-4 focus:ring-violet-400"
            />
            <button
              type="submit"
              aria-disabled={busy || !code.trim() || undefined}
              className={`w-full min-h-[56px] rounded-2xl bg-violet-500 text-white text-xl font-extrabold hover:bg-violet-400 aria-disabled:bg-violet-500/50 aria-disabled:cursor-not-allowed ${FOCUS}`}
            >
              {busy ? 'Looking…' : 'Next →'}
            </button>
          </form>
        )}

        {step === 'name' && roster && (
          <section className="space-y-5" aria-labelledby="who-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 id="who-heading" ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold focus:outline-none">Who are you?</h1>
              <SpeakButton text="Who are you? Tap your name." />
            </div>
            <p className="text-white/70">{roster.classroomName}</p>
            {roster.students.length === 0 ? (
              <p className="rounded-2xl bg-white/5 border border-white/15 p-5 text-white/80">
                No one in this class has pictures yet. Ask your teacher.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {roster.students.map((s) => (
                  <button
                    key={s.studentId}
                    type="button"
                    onClick={() => chooseStudent(s)}
                    className={`min-h-[96px] rounded-2xl bg-white/10 border-2 border-white/20 hover:border-violet-400 hover:bg-white/15 flex flex-col items-center justify-center gap-1 p-3 ${FOCUS}`}
                  >
                    <span className="text-4xl" aria-hidden="true">{avatarEmoji(s.avatarId)}</span>
                    <span className="text-lg font-bold text-white">{s.displayName}</span>
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => { saveCode(null); setRoster(null); setCode(''); setStep('code'); }}
              className={`text-sm text-white/70 underline underline-offset-4 hover:text-white min-h-[44px] rounded ${FOCUS}`}
            >
              Not your class? Change class code
            </button>
          </section>
        )}

        {step === 'pictures' && roster && student && (
          <section className="space-y-5" aria-labelledby="pictures-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 id="pictures-heading" ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold focus:outline-none">Hi {student.displayName}!</h1>
              <SpeakButton text={`Hi ${student.displayName}! Tap your two pictures, in order.`} />
            </div>
            <p className="text-lg text-white/80">Tap your 2 pictures, in order.</p>

            <div className="flex gap-4" aria-hidden="true">
              {[0, 1].map((i) => {
                const p = picked[i] ? pictureById(picked[i]!) : null;
                return (
                  <div key={i} className="w-24 h-24 rounded-2xl border-2 border-dashed border-white/40 flex flex-col items-center justify-center">
                    {p ? <span className="text-5xl">{p.emoji}</span> : <span className="text-2xl font-bold text-white/60">{i + 1}</span>}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-4 gap-3" role="group" aria-label="Your pictures">
              {roster.pictures.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => void pickPicture(p.id)}
                  // aria-disabled, not disabled: disabling the focused button
                  // would drop keyboard focus to <body>.
                  aria-disabled={busy || locked || undefined}
                  aria-pressed={picked.includes(p.id)}
                  className={`min-h-[88px] rounded-2xl border-2 flex flex-col items-center justify-center gap-1 p-2 transition-colors aria-disabled:cursor-not-allowed ${FOCUS} ${
                    locked ? 'opacity-50' : ''
                  } ${picked.includes(p.id) ? 'bg-violet-500/40 border-violet-300' : 'bg-white/10 border-white/20 hover:border-violet-400'}`}
                >
                  <span className="text-4xl" aria-hidden="true">{p.emoji}</span>
                  <span className="text-sm font-semibold text-white">{p.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={backToNames}
              aria-disabled={busy || undefined}
              className={`text-sm text-white/70 underline underline-offset-4 hover:text-white min-h-[44px] rounded aria-disabled:cursor-not-allowed ${FOCUS}`}
            >
              Not {student.displayName}? Go back
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
