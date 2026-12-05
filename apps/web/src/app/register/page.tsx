'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/api';
import { setAccessToken } from '@/lib/auth';
import { GOOGLE_SSO_CONFIGURED, useGoogleSSO } from '@/lib/google-sso';

function IconSpinner() {
  return (
    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
    </svg>
  );
}

function RegisterGoogleButton({ setError, onSuccess }: { setError: (m: string) => void; onSuccess: () => void }) {
  const { signIn, pending } = useGoogleSSO({
    role: 'teacher',
    onSuccess: () => onSuccess(),
    onError: (message) => setError(message),
  });

  return (
    <button
      type="button"
      onClick={signIn}
      disabled={pending}
      className="w-full py-3 rounded-xl text-sm font-medium border border-white/8 bg-white/3 hover:bg-white/6 hover:text-white/70 hover:border-white/15 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 text-white/50"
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

const TEACHER_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_TEACHER_LOGIN !== 'false';

export default function RegisterPage() {
  return TEACHER_LOGIN_ENABLED ? <TeacherRegisterPage /> : <StudentSignupRedirect />;
}

function StudentSignupRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/register/student');
  }, [router]);
  return <main className="min-h-screen bg-[#0a091a]" />;
}

function TeacherRegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!displayName.trim() || !email.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setIsPending(true);
    try {
      const result = await auth.register({
        email: email.trim().toLowerCase(),
        password,
        displayName: displayName.trim(),
      });
      setAccessToken(result.accessToken);
      localStorage.setItem('mindmesh_display_name', displayName.trim());
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12 relative overflow-hidden bg-[#0a091a]">
      {/* Background */}
      <div className="orb absolute -top-32 -left-32 w-96 h-96 bg-violet-600 animate-pulse-slow" />
      <div className="orb absolute bottom-0 right-0 w-80 h-80 bg-indigo-700 animate-float-slow" />

      <div className="relative w-full max-w-md animate-fade-up">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none">
            <polygon points="12,2 22,7 22,17 12,22 2,17 2,7" stroke="#818cf8" strokeWidth="1.5" fill="rgba(99,102,241,0.15)" />
            <circle cx="12" cy="12" r="3" fill="#818cf8" />
          </svg>
          <span className="text-white font-bold text-xl tracking-tight">CogniMesh</span>
        </div>

        <div className="shimmer-border rounded-2xl">
          <div className="glass-card rounded-2xl p-8 space-y-7">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-white">Create your account</h1>
              <p className="text-sm text-white/50">
                Start your adaptive learning journey with{' '}
                <span className="text-indigo-300">CogniMesh</span>
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Display Name */}
              <div className="space-y-2">
                <label htmlFor="displayName" className="block text-xs font-medium text-white/50 uppercase tracking-widest">
                  Display name
                </label>
                <input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ms. Smith"
                  className="input-glow w-full bg-white/5 border border-white/8 rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/60 focus:bg-white/8 hover:border-white/15 transition-all duration-200"
                  required
                />
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label htmlFor="email" className="block text-xs font-medium text-white/50 uppercase tracking-widest">
                  Work email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@school.edu"
                  className="input-glow w-full bg-white/5 border border-white/8 rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/60 focus:bg-white/8 hover:border-white/15 transition-all duration-200"
                  required
                />
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label htmlFor="password" className="block text-xs font-medium text-white/50 uppercase tracking-widest">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  minLength={8}
                  className="input-glow w-full bg-white/5 border border-white/8 rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/60 focus:bg-white/8 hover:border-white/15 transition-all duration-200"
                  required
                />
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
                  <span>&#9888;&#65039;</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={isPending}
                className="btn-press w-full py-3.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-indigo-900/40 flex items-center justify-center gap-2"
              >
                {isPending ? (
                  <>
                    <IconSpinner />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <span>Create teacher account</span>
                )}
              </button>
            </form>

            {GOOGLE_SSO_CONFIGURED && (
              <>
                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-white/6" />
                  <span className="text-white/50 text-xs">or</span>
                  <div className="flex-1 h-px bg-white/6" />
                </div>

                {/* Google SSO */}
                <RegisterGoogleButton setError={setError} onSuccess={() => router.push('/dashboard')} />
              </>
            )}

            <div className="space-y-2 text-center text-xs text-white/50">
              <p>
                Already have an account?{' '}
                <Link href="/login" className="text-indigo-400 hover:text-indigo-300 transition-colors font-medium">
                  Sign in
                </Link>
              </p>
              <p>
                Parent or guardian?{' '}
                <Link href="/register/student" className="text-violet-400 hover:text-violet-300 transition-colors font-medium">
                  Sign up a student
                </Link>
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
