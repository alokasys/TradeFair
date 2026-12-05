'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getMe, getDisplayName } from '@/lib/auth';
import { api } from '@/lib/api';
import { signOut } from '@/lib/sign-out';
import { isActiveLink, navLinksFor } from './nav-links';

function computeLevel(xp: number): number {
  if (xp <= 0) return 1;
  return Math.floor(1 + Math.sqrt(xp / 50)) || 1;
}

function xpForNextLevel(level: number): number {
  return Math.round(50 * level * level);
}

export default function SideNav() {
  const pathname = usePathname();
  const [displayName, setDisplayName] = useState('Explorer');
  const [xpTotal, setXpTotal]         = useState(0);
  const [role, setRole]               = useState<string | null>(null);

  useEffect(() => {
    // Not a lazy useState initializer: getDisplayName() reads
    // localStorage, which the server render can't see (guarded to
    // return the 'Explorer' fallback there) — computing it lazily on the
    // client would make its first render diverge from the server-
    // rendered HTML. Keeping this in the post-hydration effect avoids
    // that mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDisplayName(getDisplayName());
    getMe().then((me) => {
      if (!me) return;
      setRole(me.role);
      if (me.studentId) {
        api.gamification.stats(me.studentId)
          .then((stats) => setXpTotal(stats.xpTotal))
          .catch(() => {});
      }
    });
  }, []);

  const level       = computeLevel(xpTotal);
  const nextLevelXp = xpForNextLevel(level);
  const prevLevelXp = xpForNextLevel(level - 1);
  const levelProgress = nextLevelXp > prevLevelXp
    ? Math.min(100, Math.round(((xpTotal - prevLevelXp) / (nextLevelXp - prevLevelXp)) * 100))
    : 100;

  return (
    <aside className="hidden lg:flex flex-col fixed left-0 top-0 w-64 h-screen overflow-y-auto bg-white border-r-2 border-student-border shadow-[4px_0_16px_rgba(0,0,0,0.05)] z-40 py-7 px-4 gap-5">

      {/* ── Logo ── */}
      <div className="flex items-center gap-2.5 px-2 mb-1">
        <div className="w-10 h-10 rounded-xl bg-[color-mix(in_srgb,var(--s-primary)_12%,white)] border-2 border-[color-mix(in_srgb,var(--s-primary)_35%,white)] flex items-center justify-center text-xl">
          🧠
        </div>
        <span className="font-nunito font-extrabold text-xl text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">CogniMesh</span>
      </div>

      {/* ── User card ── */}
      <div className="bg-student-alt border border-student-border rounded-2xl p-4 flex flex-col items-center gap-2 text-center">
        <div aria-hidden="true" className="w-14 h-14 rounded-2xl bg-[color-mix(in_srgb,var(--s-primary)_12%,white)] border-2 border-[color-mix(in_srgb,var(--s-primary)_35%,white)] flex items-center justify-center text-3xl">
          {role === 'teacher' ? '🍎' : '🎓'}
        </div>
        <p className="font-nunito font-extrabold text-sm text-student-text">Hi, {displayName}!</p>
        <p className="font-nunito text-xs text-student-muted font-semibold">
          {role === 'teacher' ? '👨‍🏫 Teacher' : `⭐ Level ${level} Learner`}
        </p>

        {/* XP bar (students only) */}
        {role !== 'teacher' && (
          <div className="w-full mt-1">
            <div className="flex justify-between font-nunito text-xs text-student-muted font-bold mb-1">
              <span>{xpTotal.toLocaleString()} XP</span>
              <span>Lv {level + 1}</span>
            </div>
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill bg-student-gradient"
                style={{ width: `${levelProgress}%` }}
              />
            </div>
          </div>
        )}

        <Link
          href="/profile"
          className="mt-1 text-xs font-nunito font-bold text-[color-mix(in_srgb,var(--s-primary)_80%,black)] bg-[color-mix(in_srgb,var(--s-primary)_12%,white)] hover:bg-[color-mix(in_srgb,var(--s-primary)_20%,white)] border border-[color-mix(in_srgb,var(--s-primary)_35%,white)] inline-flex items-center min-h-[44px] px-4 rounded-full transition-colors"
        >
          View Profile →
        </Link>
      </div>

      {/* ── Nav links ── */}
      <nav className="flex flex-col gap-1 flex-1">
        {navLinksFor(role).map((link) => {
          const isActive = isActiveLink(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-nunito font-bold text-sm transition-all duration-150 ${
                isActive
                  ? 'bg-[color-mix(in_srgb,var(--s-primary)_12%,white)] text-[color-mix(in_srgb,var(--s-primary)_75%,black)] shadow-sm'
                  : 'text-student-muted hover:bg-student-alt hover:text-student-text'
              }`}
            >
              <span className="text-xl">{link.emoji}</span>
              {link.label}
              {isActive && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[var(--s-primary)]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* ── Footer ── */}
      <div className="px-2 pt-3 border-t border-student-border flex flex-col gap-2">
        <button
          type="button"
          onClick={signOut}
          className="flex items-center gap-3 px-2 min-h-[44px] rounded-2xl font-nunito font-bold text-sm text-student-muted hover:bg-student-alt hover:text-student-text transition-colors"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-xl">logout</span>
          Log out
        </button>
        <p className="font-nunito text-xs text-student-muted font-semibold">CogniMesh v{process.env.NEXT_PUBLIC_APP_VERSION}</p>
      </div>
    </aside>
  );
}
