'use client';

import { getMe, handleSessionExpired, sessionHasEnded } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

// How often to re-check whether the session is still alive while a
// protected page sits open — a fresh /auth/me call, since the access
// token lives in an httpOnly cookie this page's JS can't inspect
// directly. Catches the token's TTL expiring while the tab sat open,
// without waiting for some other in-flight request to surface a 401 first.
const IDLE_CHECK_INTERVAL_MS = 30_000;
// getMe() keeps retrying while the API can't be reached; past this, say so.
const SLOW_CHECK_MS = 4_000;

function LoadingScreen({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-[#0a091a] flex flex-col items-center justify-center gap-4">
      <svg aria-hidden="true" className="w-8 h-8 animate-spin text-brand-400" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
        <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
      </svg>
      <p aria-hidden="true" className="text-white/60 text-sm font-medium">{message}</p>
    </div>
  );
}

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [expiring, setExpiring] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let interval: number | undefined;
    const slowTimer = window.setTimeout(() => setSlow(true), SLOW_CHECK_MS);

    function expireAndRedirect() {
      if (!handleSessionExpired()) return; // some other check already caught this
      setExpiring(true);
      // A beat for "signing you out" to actually be readable, instead of
      // an instant blank-to-login flash the user has no chance to see.
      window.setTimeout(() => {
        window.location.href = '/login?expired=1';
      }, 700);
    }

    async function checkStillLoggedIn() {
      if ((await sessionHasEnded()) && !cancelled) expireAndRedirect();
    }

    // Also check the moment the tab regains focus — catches a session
    // that died while this tab sat idle in the background, without
    // waiting for the next poll to come around.
    function onVisibilityChange() {
      if (document.visibilityState === 'visible') void checkStillLoggedIn();
    }

    getMe().then((me) => {
      if (cancelled) return;
      window.clearTimeout(slowTimer);
      if (!me) {
        router.replace('/login');
        return;
      }
      setChecked(true);
      interval = window.setInterval(checkStillLoggedIn, IDLE_CHECK_INTERVAL_MS);
      document.addEventListener('visibilitychange', onVisibilityChange);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [router]);

  const status = expiring
    ? 'Your session has ended — signing you out…'
    : !checked
      ? (slow ? 'Still trying to reach CogniMesh…' : 'Checking your session…')
      : '';

  // The status region stays mounted across the swap to and from the page,
  // so screen readers announce each change, sign-out included.
  return (
    <>
      <p role="status" className="sr-only">{status}</p>
      {status ? <LoadingScreen message={status} /> : children}
    </>
  );
}
