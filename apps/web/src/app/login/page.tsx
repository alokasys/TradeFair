'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { GOOGLE_SSO_CONFIGURED, useGoogleSSO } from '@/lib/google-sso';
import { consumeLastLogin, getMe, setAccessToken } from '@/lib/auth';

/* ──────────────────────────────────────────
   Types
────────────────────────────────────────── */
type Role = 'teacher' | 'student';

// Inlined by Next.js at build time — see .env.production.example. Kept in
// sync with the API's ENABLE_TEACHER_LOGIN flag, but set independently
// since there's no runtime way for a pre-login page to ask the API.
const TEACHER_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_TEACHER_LOGIN !== 'false';
// The demo lesson, off unless turned on; keep in sync with the API's ENABLE_DEMO.
const DEMO_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO === 'true';

/* ──────────────────────────────────────────
   Icons (inline SVG — zero extra deps)
────────────────────────────────────────── */
function IconMail() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-4 h-4">
      <rect x="2" y="4" width="16" height="13" rx="2" />
      <path d="M2 7l8 5 8-5" />
    </svg>
  );
}
function IconLock() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-4 h-4">
      <rect x="4" y="9" width="12" height="9" rx="2" />
      <path d="M7 9V7a3 3 0 016 0v2" />
    </svg>
  );
}
function IconEye({ off }: { off: boolean }) {
  return off ? (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-4 h-4">
      <path d="M3 3l14 14M8.7 8.7A3 3 0 0011.3 11.3M6.3 5.3A8.5 8.5 0 012 10s3 5 8 5a8 8 0 003.7-.9M10 5c4.4.2 7.2 4 8 5a11 11 0 01-1.5 2" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-4 h-4">
      <path d="M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5z" />
      <circle cx="10" cy="10" r="2.5" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="w-3 h-3">
      <path d="M4 10l4 4 8-8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconSpinner() {
  return (
    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
    </svg>
  );
}

/* ──────────────────────────────────────────
   Stat card (left panel)
────────────────────────────────────────── */
function StatCard({ emoji, value, label, delay }: { emoji: string; value: string; label: string; delay: string }) {
  return (
    <div
      className="glass-card rounded-2xl px-5 py-4 flex items-center gap-4 animate-float"
      style={{ animationDelay: delay }}
    >
      <span className="text-2xl">{emoji}</span>
      <div>
        <p className="text-white font-bold text-lg leading-none">{value}</p>
        <p className="text-indigo-200/70 text-xs mt-0.5">{label}</p>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────
   Left brand panel
────────────────────────────────────────── */
function BrandPanel() {
  return (
    <div className="hidden lg:flex lg:w-[58%] relative flex-col justify-between p-12 overflow-hidden bg-mesh-gradient hex-grid">

      {/* Ambient orbs */}
      <div className="orb absolute -top-32 -left-32 w-96 h-96 bg-violet-600 animate-pulse-slow" />
      <div className="orb absolute bottom-0 right-0 w-80 h-80 bg-indigo-700 animate-float-slow" />
      <div className="orb absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-fuchsia-700 animate-float-delay" />

      {/* Logo */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
            <polygon points="12,2 22,7 22,17 12,22 2,17 2,7" stroke="#818cf8" strokeWidth="1.5" fill="rgba(99,102,241,0.15)" />
            <circle cx="12" cy="12" r="3" fill="#818cf8" />
            <line x1="12" y1="5" x2="12" y2="9" stroke="#818cf8" strokeWidth="1.5" />
            <line x1="12" y1="15" x2="12" y2="19" stroke="#818cf8" strokeWidth="1.5" />
            <line x1="5.7" y1="8.5" x2="9.1" y2="10.5" stroke="#818cf8" strokeWidth="1.5" />
            <line x1="14.9" y1="13.5" x2="18.3" y2="15.5" stroke="#818cf8" strokeWidth="1.5" />
          </svg>
        </div>
        <span className="text-white font-bold text-xl tracking-tight">CogniMesh</span>
      </div>

      {/* Hero copy */}
      <div className="relative z-10 space-y-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/20 text-indigo-300 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            AI-Powered Adaptive Learning
          </div>
          <h1 className="text-4xl xl:text-5xl font-bold leading-tight">
            <span className="text-white">Where learning</span>
            <br />
            <span className="gradient-text">meets intelligence</span>
          </h1>
          <p className="text-indigo-100/90 text-base leading-relaxed max-w-xs">
            Personalized K-8 education that adapts in real time to every student&apos;s unique learning pace.
          </p>
        </div>

        {/* Feature list */}
        <ul className="space-y-3">
          {[
            { icon: '🧠', text: 'Adaptive IRT engine adjusts difficulty in real time' },
            { icon: '🏆', text: 'Gamified XP, badges, and achievement streaks' },
            ...(TEACHER_LOGIN_ENABLED ? [{ icon: '📊', text: 'Class progress dashboards for teachers' }] : []),
          ].map(({ icon, text }) => (
            <li key={text} className="flex items-start gap-3 text-sm text-indigo-100/70">
              <span className="mt-0.5 text-base">{icon}</span>
              <span>{text}</span>
            </li>
          ))}
        </ul>

        {/* Stat cards: product facts only. Usage numbers or compliance
            claims need a real source before they go here. */}
        <div className="flex flex-col gap-3 pt-2">
          <StatCard emoji="🎓" value="K–8"     label="Every grade, kindergarten to 8th" delay="0s" />
          <StatCard emoji="📚" value="4"       label="Subjects: math, reading, science, social studies" delay="1s" />
          <StatCard emoji="✏️" value="23,000+" label="Practice questions" delay="2s" />
        </div>
      </div>

      {/* Bottom tagline */}
      <p className="relative z-10 text-indigo-200/80 text-xs">
        {TEACHER_LOGIN_ENABLED
          ? 'A parent, guardian or teacher sets up each student account.'
          : 'A parent or guardian sets up each student account.'}
      </p>
    </div>
  );
}

/* ──────────────────────────────────────────
   Role toggle
────────────────────────────────────────── */
function RoleToggle({ role, onChange }: { role: Role; onChange: (r: Role) => void }) {
  return (
    <div className="relative flex p-1 rounded-xl bg-white/5 border border-white/8 overflow-hidden">
      {/* Sliding pill */}
      <div
        className="absolute top-1 bottom-1 rounded-lg bg-indigo-600 transition-all duration-300 ease-in-out shadow-lg shadow-indigo-900/50"
        style={{
          width: 'calc(50% - 4px)',
          left: role === 'teacher' ? '4px' : 'calc(50%)',
        }}
      />
      {(['teacher', 'student'] as Role[]).map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => onChange(r)}
          className={`relative z-10 flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200 ${
            role === r ? 'text-white' : 'text-white/50 hover:text-white/70'
          }`}
        >
          <span>{r === 'teacher' ? '\u{1F468}\u200D\u{1F3EB}' : '\u2B50'}</span>
          <span className="capitalize">{r}</span>
        </button>
      ))}
    </div>
  );
}

/* ──────────────────────────────────────────
   Input field
────────────────────────────────────────── */
function InputField({
  label, id, type, value, onChange, icon, placeholder, suffix,
}: {
  label: string; id: string; type: string; value: string;
  onChange: (v: string) => void; icon: React.ReactNode;
  placeholder: string; suffix?: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs font-medium text-white/50 uppercase tracking-widest">
        {label}
      </label>
      <div className="relative group">
        {/* Left icon */}
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 group-focus-within:text-indigo-400 transition-colors">
          {icon}
        </span>
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={id}
          className={`
            input-glow w-full bg-white/5 border border-white/8
            rounded-xl pl-11 ${suffix ? 'pr-14' : 'pr-11'} py-3.5 text-sm text-white
            placeholder:text-white/20
            focus:outline-none focus:border-indigo-500/60 focus:bg-white/8
            hover:border-white/15
            transition-all duration-200
          `}
        />
        {/* Right slot */}
        {suffix && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2">{suffix}</span>
        )}
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────
   Google SSO button
────────────────────────────────────────── */
function GoogleSSOButton({ role, setError }: { role: Role; setError: (msg: string) => void }) {
  const { signIn, pending } = useGoogleSSO({
    role,
    onSuccess: () => {
      window.location.href = '/dashboard';
    },
    onError: (message) => setError(message),
  });

  return (
    <button
      type="button"
      onClick={signIn}
      disabled={pending}
      className="
        w-full py-3 rounded-xl text-sm font-medium
        border border-white/8 bg-white/3
        hover:bg-white/6 hover:text-white/70 hover:border-white/15
        disabled:opacity-40 disabled:cursor-not-allowed
        transition-all duration-200 flex items-center justify-center gap-2
        text-white/50
      "
    >
      {pending ? (
        <IconSpinner />
      ) : (
        <svg className="w-4 h-4" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
      )}
      {pending ? 'Signing in...' : 'Continue with Google'}
    </button>
  );
}

/* ──────────────────────────────────────────
   Main login page
────────────────────────────────────────── */
// useSearchParams must be wrapped in Suspense for static export builds.
export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#0a091a]" />}>
      <LoginPageInner />
    </Suspense>
  );
}

function LoginPageInner() {
  const searchParams = useSearchParams();
  const [role, setRole]           = useState<Role>(TEACHER_LOGIN_ENABLED ? 'teacher' : 'student');
  const showGoogle = role === 'teacher' && TEACHER_LOGIN_ENABLED && GOOGLE_SSO_CONFIGURED;
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [showPass, setShowPass]   = useState(false);
  const [remember, setRemember]   = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [error, setError]         = useState('');
  const [isPending, setIsPending] = useState(false);
  const [demoPending, setDemoPending] = useState(false);
  const sessionExpired = searchParams.get('expired') === '1';

  useEffect(() => {
    // Checked async against /auth/me, not the isLoggedIn() flag cookie —
    // on a split-domain deployment (frontend/API on different registrable
    // domains) that cookie is set on the API's own domain and is never
    // readable from this page's origin via document.cookie, regardless of
    // its SameSite/Secure attributes.
    getMe().then((me) => { if (me) window.location.href = '/dashboard'; });
    // Only ever set on an involuntary TTL sign-out, never on a manual
    // "Sign out" click — see lib/auth.ts's handleSessionExpired. Reading
    // it here (not a lazy useState initializer) for the same reason as
    // getDisplayName() elsewhere: it's a cookie, invisible to the server
    // render, so computing it lazily on the client would diverge from
    // the server-rendered HTML.
    const lastLogin = consumeLastLogin();
    if (lastLogin) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEmail(lastLogin.email);
      if (lastLogin.role === 'student' || (lastLogin.role === 'teacher' && TEACHER_LOGIN_ENABLED)) {
        setRole(lastLogin.role);
      }
    }
  }, []);

  const handleDemo = async () => {
    setError('');
    setDemoPending(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';
      const res = await fetch(`${apiUrl}/auth/demo`, {
        method: 'POST',
        credentials: 'include',
      });
      const body = await res.json().catch(() => null);

      if (!res.ok) {
        setError(body?.message ?? body?.code ?? `Could not start demo (${res.status})`);
        return;
      }

      if (body?.data?.accessToken) setAccessToken(body.data.accessToken);
      localStorage.setItem('mindmesh_display_name', 'Explorer');
      window.location.href = '/dashboard';
    } catch (err) {
      setError(`Could not reach the server: ${err instanceof Error ? err.message : 'unknown error'}`);
    } finally {
      setDemoPending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setIsPending(true);
    try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';
        const res = await fetch(`${apiUrl}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        });

        const body = await res.json().catch(() => null);

        if (!res.ok) {
          setError(body?.message ?? body?.code ?? `Login failed (${res.status})`);
          return;
        }

        if (!body?.data) {
          setError('Unexpected response from server');
          return;
        }

        // The httpOnly cookie alone isn't reliable cross-site (Safari
        // blocks it outright) — this Bearer token is what actually makes
        // every subsequent API call authenticated in that case.
        if (body.data.accessToken) setAccessToken(body.data.accessToken);
        localStorage.setItem('mindmesh_display_name', email.split('@')[0] || 'Explorer');
        window.location.href = '/dashboard';
      } catch (err) {
        setError(`Could not reach the server: ${err instanceof Error ? err.message : 'unknown error'}`);
      } finally {
        setIsPending(false);
      }
  };

  return (
    <main className="min-h-screen flex bg-[#0a091a]">
      {/* ── Left brand panel ── */}
      <BrandPanel />

      {/* ── Right form panel ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative overflow-hidden">

        {/* Mobile orb */}
        <div className="orb lg:hidden absolute -top-24 -right-24 w-64 h-64 bg-indigo-700" />

        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-2 mb-10">
          <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none">
            <polygon points="12,2 22,7 22,17 12,22 2,17 2,7" stroke="#818cf8" strokeWidth="1.5" fill="rgba(99,102,241,0.15)" />
            <circle cx="12" cy="12" r="3" fill="#818cf8" />
          </svg>
          <span className="text-white font-bold text-xl tracking-tight">CogniMesh</span>
        </div>

        {/* Card */}
        <div className="relative w-full max-w-md animate-fade-up">
          <div className="shimmer-border rounded-2xl">
            <div className="glass-card rounded-2xl p-8 space-y-7">

              {/* Header */}
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-white">Welcome back</h2>
                <p className="text-sm text-white/50">
                  Sign in to your{' '}
                  <span className="text-indigo-300">CogniMesh</span>{' '}
                  {role} account
                </p>
              </div>

              {/* Session-expired notice */}
              {sessionExpired && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
                  <span>⏱️</span>
                  <span>You were signed out after a period of inactivity. Sign in again to pick up where you left off.</span>
                </div>
              )}

              {/* Role toggle */}
              {TEACHER_LOGIN_ENABLED && (
                <RoleToggle role={role} onChange={(r) => { setRole(r); setError(''); }} />
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email / Username */}
                <InputField
                  label={role === 'teacher' ? 'Work email' : 'Email'}
                  id="email"
                  type="email"
                  value={email}
                  onChange={setEmail}
                  placeholder={role === 'teacher' ? 'you@school.edu' : 'you@example.com'}
                  icon={<IconMail />}
                />

                {/* Password */}
                <InputField
                  label="Password"
                  id="current-password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={setPassword}
                  placeholder="••••••••"
                  icon={<IconLock />}
                  suffix={
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-white/50 hover:text-indigo-400 transition-colors"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                    >
                      <IconEye off={showPass} />
                    </button>
                  }
                />

                {/* Remember + Forgot */}
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setRemember((r) => !r)}
                    className="flex items-center gap-2.5 min-h-[44px] group"
                  >
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border transition-all duration-150 ${
                        remember
                          ? 'bg-indigo-500 border-indigo-500'
                          : 'border-white/20 group-hover:border-white/40'
                      }`}
                    >
                      {remember && <IconCheck />}
                    </span>
                    <span className="text-xs text-white/50 group-hover:text-white/60 transition-colors select-none">
                      Remember me
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-expanded={showResetHelp}
                    aria-controls="forgot-password-help"
                    onClick={() => setShowResetHelp((open) => !open)}
                    className="min-h-[44px] text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <div
                  id="forgot-password-help"
                  hidden={!showResetHelp}
                  className="p-3 rounded-xl bg-white/5 border border-white/10 text-white/80 text-xs leading-relaxed"
                >
                  {role === 'student' ? (
                    <>
                      <p>Did your teacher make your login? Ask your teacher for a new password.</p>
                      <p className="mt-2">
                        Did a parent sign you up? They can email{' '}
                        <a href="mailto:admin.alokasys@gmail.com" className="text-indigo-300 underline">admin.alokasys@gmail.com</a>{' '}
                        from the address they signed up with.
                      </p>
                    </>
                  ) : (
                    <p>
                      Resetting a password by email isn&apos;t available yet. Email{' '}
                      <a href="mailto:admin.alokasys@gmail.com" className="text-indigo-300 underline">admin.alokasys@gmail.com</a>{' '}
                      from the address you signed up with.
                    </p>
                  )}
                </div>

                {/* Error message */}
                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
                    <span>⚠️</span>
                    <span>{error}</span>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isPending}
                  className="
                    btn-press w-full py-3.5 rounded-xl font-semibold text-sm text-white
                    bg-gradient-to-r from-indigo-600 to-violet-600
                    hover:from-indigo-500 hover:to-violet-500
                    disabled:opacity-60 disabled:cursor-not-allowed
                    transition-all duration-200
                    shadow-lg shadow-indigo-900/40
                    flex items-center justify-center gap-2
                  "
                >
                  {isPending ? (
                    <>
                      <IconSpinner />
                      <span>Signing in…</span>
                    </>
                  ) : (
                    <span>Sign in as {role === 'teacher' ? 'Teacher' : 'Student'} →</span>
                  )}
                </button>
              </form>

              {/* Divider — only when an alternative follows it */}
              {(role === 'student' || showGoogle) && (
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-white/6" />
                  <span className="text-white/50 text-xs">or</span>
                  <div className="flex-1 h-px bg-white/6" />
                </div>
              )}

              {/* Google SSO — students only ever log into an existing
                  account with a real Google identity; a teacher-provisioned
                  student's login is a synthetic address with no Google
                  account behind it, and a brand-new student account can no
                  longer be created this way (see auth.service.ts
                  googleLoginWithCode) — so this only makes sense for
                  teachers. */}
              {showGoogle && <GoogleSSOButton role={role} setError={setError} />}

              {/* Young students: class code + name + pictures, no typing an email */}
              {role === 'student' && (
                <Link
                  href="/class-login"
                  className="
                    btn-press w-full py-3 rounded-xl text-sm font-medium no-underline
                    border border-violet-500/30 bg-violet-500/10 text-violet-300
                    hover:bg-violet-500/15 hover:border-violet-500/50
                    transition-all duration-200 flex items-center justify-center gap-2
                  "
                >
                  <span aria-hidden="true">🐾</span> Sign in with my class code and pictures
                </Link>
              )}

              {/* Demo — student only, no account needed, and only when turned on */}
              {DEMO_ENABLED && role === 'student' && (
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={demoPending}
                  className="
                    btn-press w-full py-3 rounded-xl text-sm font-medium
                    border border-violet-500/30 bg-violet-500/10 text-violet-300
                    hover:bg-violet-500/15 hover:border-violet-500/50
                    disabled:opacity-50 disabled:cursor-not-allowed
                    transition-all duration-200 flex items-center justify-center gap-2
                  "
                >
                  {demoPending ? (
                    <>
                      <IconSpinner />
                      <span>Starting demo…</span>
                    </>
                  ) : (
                    <span>⭐ Try a demo lesson — no signup required</span>
                  )}
                </button>
              )}

              {/* Register links */}
              <p className="text-center text-xs text-white/50">
                New to CogniMesh?{' '}
                {TEACHER_LOGIN_ENABLED && (
                  <>
                    <Link href="/register" className="text-indigo-400 hover:text-indigo-300 transition-colors font-medium">
                      Create a teacher account
                    </Link>
                    {' · '}
                  </>
                )}
                <Link href="/register/student" className="text-violet-400 hover:text-violet-300 transition-colors font-medium">
                  Sign up a student
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-white/60">
          © 2026 CogniMesh Inc. ·{' '}
          <Link href="/privacy" className="hover:text-white/70 transition-colors">Privacy</Link>
          {' '}·{' '}
          <Link href="/terms" className="hover:text-white/70 transition-colors">Terms</Link>
        </p>
      </div>
    </main>
  );
}
