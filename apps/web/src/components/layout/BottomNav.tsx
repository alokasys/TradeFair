'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getMe } from '@/lib/auth';
import { isActiveLink, navLinksFor } from './nav-links';

export default function BottomNav() {
  const pathname = usePathname();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    getMe().then((me) => { if (me) setRole(me.role); });
  }, []);

  return (
    <nav data-fixed-bar className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t-2 border-student-border px-2 pb-safe shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
      <div className="flex items-center justify-around py-2">
        {navLinksFor(role).map((item) => {
          const isActive = isActiveLink(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-0.5 px-2 py-1.5 min-w-[56px] group"
            >
              <div
                className={`flex items-center justify-center w-12 h-9 rounded-2xl transition-all duration-200 ${
                  isActive
                    ? 'bg-[color-mix(in_srgb,var(--s-primary)_12%,white)] scale-110'
                    : 'group-hover:bg-student-border'
                }`}
              >
                <span className={`text-xl transition-transform duration-200 ${isActive ? 'scale-110' : ''}`}>
                  {item.emoji}
                </span>
              </div>
              <span
                className={`text-[10px] font-nunito transition-colors duration-200 ${
                  isActive
                    ? 'text-[color-mix(in_srgb,var(--s-primary)_75%,black)] font-extrabold'
                    : 'text-student-muted font-semibold'
                }`}
              >
                {item.label}
              </span>
              {isActive && (
                <span className="w-1 h-1 rounded-full bg-[var(--s-primary)] mt-0.5" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
