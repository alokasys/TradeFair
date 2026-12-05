'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getMe, getDisplayName } from '@/lib/auth';
import { api } from '@/lib/api';

export default function TopNav() {
  const [xpTotal, setXpTotal]         = useState(0);
  const [displayName, setDisplayName] = useState('Explorer');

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
      if (me?.studentId) {
        api.gamification.stats(me.studentId)
          .then((s) => setXpTotal(s.xpTotal))
          .catch(() => {});
      }
    });
  }, []);

  return (
    <header data-fixed-bar className="lg:hidden sticky top-0 z-50 bg-white border-b-2 border-student-border px-4 py-3 flex items-center justify-between shadow-[0_2px_8px_rgba(0,0,0,0.05)]">
      {/* Logo */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-[color-mix(in_srgb,var(--s-primary)_12%,white)] border border-[color-mix(in_srgb,var(--s-primary)_35%,white)] flex items-center justify-center text-base">
          🧠
        </div>
        <span className="font-nunito font-extrabold text-lg text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">CogniMesh</span>
      </div>

      {/* Right: XP badge + avatar */}
      <div className="flex items-center gap-3">
        {xpTotal > 0 && (
          <span className="inline-flex items-center gap-1 bg-xp-light border border-xp-border text-[#92400E] text-xs font-nunito font-extrabold px-2.5 py-1 rounded-full">
            ⚡ {xpTotal.toLocaleString()} XP
          </span>
        )}
        <Link href="/profile" className="w-11 h-11 rounded-xl bg-[color-mix(in_srgb,var(--s-primary)_12%,white)] border border-[color-mix(in_srgb,var(--s-primary)_35%,white)] flex items-center justify-center text-sm font-nunito font-extrabold text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
          {displayName.charAt(0).toUpperCase()}
        </Link>
      </div>
    </header>
  );
}
