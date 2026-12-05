'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ApiError, auth } from '@/lib/api';
import { setAccessToken } from '@/lib/auth';
import { GRADE_LEVELS, gradeLabel } from '@/lib/grades';

const GRADES: Array<{ value: string; label: string }> = GRADE_LEVELS.map((g) => ({ value: g, label: gradeLabel(g) }));

const inputClass =
  'input-glow w-full bg-white/5 border border-white/8 rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-indigo-500/60 focus:bg-white/8 hover:border-white/15 transition-all duration-200';
const labelClass = 'block text-xs font-medium text-white/60 uppercase tracking-widest';
const hintClass = 'text-xs text-white/60';
const legendClass = 'text-sm font-semibold text-white mb-4';

type FormError = { message: string; emailTaken?: boolean };

export default function StudentSignupPage() {
  const [childName, setChildName] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [parentName, setParentName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<FormError | null>(null);
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!childName.trim() || !gradeLevel || parentName.trim().length < 2 || !email.trim() || !password) {
      setError({ message: 'Please fill in every field.' });
      return;
    }
    if (password.length < 8) {
      setError({ message: 'The password needs at least 8 characters.' });
      return;
    }
    if (!consent) {
      setError({ message: 'Please tick the box to confirm you are the parent or guardian and agree.' });
      return;
    }

    setIsPending(true);
    try {
      const result = await auth.registerChild({
        parentName: parentName.trim(),
        email: email.trim().toLowerCase(),
        password,
        childName: childName.trim(),
        gradeLevel,
        consent: true,
      });
      setAccessToken(result.accessToken);
      localStorage.setItem('mindmesh_display_name', childName.trim());
      window.location.href = '/dashboard';
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError({ message: 'That email already has an account.', emailTaken: true });
      } else if (err instanceof ApiError && err.status === 400) {
        setError({ message: 'Something in the form needs another look. Check the email address and grade.' });
      } else {
        setError({ message: err instanceof Error ? err.message : 'Sign-up failed. Please try again.' });
      }
      setIsPending(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12 relative overflow-hidden bg-[#0a091a]">
      <div className="orb absolute -top-32 -left-32 w-96 h-96 bg-violet-600 animate-pulse-slow" />
      <div className="orb absolute bottom-0 right-0 w-80 h-80 bg-indigo-700 animate-float-slow" />

      <div className="relative w-full max-w-md animate-fade-up">
        <div className="flex items-center justify-center gap-2 mb-8">
          <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
            <polygon points="12,2 22,7 22,17 12,22 2,17 2,7" stroke="#818cf8" strokeWidth="1.5" fill="rgba(99,102,241,0.15)" />
            <circle cx="12" cy="12" r="3" fill="#818cf8" />
          </svg>
          <span className="text-white font-bold text-xl tracking-tight">CogniMesh</span>
        </div>

        <div className="shimmer-border rounded-2xl">
          <div className="glass-card rounded-2xl p-8 space-y-7">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-white">Sign up a student</h1>
              <p className="text-sm text-white/60 leading-relaxed">
                For parents and guardians. Your child will sign in with the email and
                password you choose here.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-7">
              <fieldset className="space-y-5">
                <legend className={legendClass}>Your child</legend>
                <div className="space-y-2">
                  <label htmlFor="childName" className={labelClass}>First name or nickname</label>
                  <input
                    id="childName"
                    type="text"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder="Mia"
                    maxLength={50}
                    autoComplete="off"
                    aria-describedby="childName-hint"
                    className={inputClass}
                    required
                  />
                  <p id="childName-hint" className={hintClass}>Shown in the app. No last name needed.</p>
                </div>
                <div className="space-y-2">
                  <label htmlFor="gradeLevel" className={labelClass}>Grade</label>
                  <select
                    id="gradeLevel"
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    className={`${inputClass} appearance-none`}
                    required
                  >
                    <option value="" disabled className="bg-[#15132b]">Choose a grade</option>
                    {GRADES.map((g) => (
                      <option key={g.value} value={g.value} className="bg-[#15132b] text-white">{g.label}</option>
                    ))}
                  </select>
                </div>
              </fieldset>

              <fieldset className="space-y-5">
                <legend className={legendClass}>You (parent or guardian)</legend>
                <div className="space-y-2">
                  <label htmlFor="parentName" className={labelClass}>Your name</label>
                  <input
                    id="parentName"
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Pat Lee"
                    maxLength={100}
                    autoComplete="name"
                    className={inputClass}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="email" className={labelClass}>Your email</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    aria-describedby="email-hint"
                    className={inputClass}
                    required
                  />
                  <p id="email-hint" className={hintClass}>Used to sign in. Each child needs a different email.</p>
                </div>
                <div className="space-y-2">
                  <label htmlFor="password" className={labelClass}>Password</label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      aria-describedby="password-hint"
                      className={`${inputClass} pr-14`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] text-xs text-white/60 hover:text-indigo-300 transition-colors"
                    >
                      {showPass ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <p id="password-hint" className={hintClass}>At least 8 characters.</p>
                </div>
              </fieldset>

              <div className="flex items-start gap-3">
                <input
                  id="consent"
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 w-5 h-5 shrink-0 accent-indigo-500"
                  required
                />
                <label htmlFor="consent" className="text-xs text-white/70 leading-relaxed">
                  I&apos;m this child&apos;s parent or legal guardian. I agree to the{' '}
                  <Link href="/privacy" target="_blank" className="text-indigo-300 underline">
                    Privacy Policy<span className="sr-only"> (opens in a new tab)</span>
                  </Link>{' '}
                  and{' '}
                  <Link href="/terms" target="_blank" className="text-indigo-300 underline">
                    Terms<span className="sr-only"> (opens in a new tab)</span>
                  </Link>
                  , and I consent to CogniMesh keeping my child&apos;s name, grade and practice
                  answers to run their lessons.
                </label>
              </div>

              <div role="alert">
                {error && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
                    {error.message}
                    {error.emailTaken && (
                      <>
                        {' '}
                        <Link href="/login" className="text-indigo-300 underline font-medium">Sign in instead</Link>
                      </>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="btn-press w-full min-h-[52px] rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-indigo-900/40 flex items-center justify-center gap-2"
              >
                {isPending ? 'Creating account…' : 'Create student account'}
              </button>
            </form>

            <div className="space-y-2 text-center text-xs text-white/60">
              <p>
                Already have an account?{' '}
                <Link href="/login" className="text-indigo-300 hover:text-indigo-200 transition-colors font-medium">Sign in</Link>
              </p>
              <p>
                Have a class code from school?{' '}
                <Link href="/class-login" className="text-violet-300 hover:text-violet-200 transition-colors font-medium">Sign in with it</Link>
              </p>
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-white/60">
          &copy; 2026 CogniMesh Inc. &middot;{' '}
          <Link href="/privacy" className="hover:text-white/70 transition-colors">Privacy</Link>
          {' '}&middot;{' '}
          <Link href="/terms" className="hover:text-white/70 transition-colors">Terms</Link>
        </p>
      </div>
    </main>
  );
}
