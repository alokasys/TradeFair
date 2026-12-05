'use client';

import { useSyncExternalStore } from 'react';

const COLORS = ['#22c55e', '#6366f1', '#f59e0b', '#ec4899', '#06b6d4'];

// Fixed rather than random, so every render (and test) draws the same burst.
const PIECES = Array.from({ length: 48 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 12) * 0.08,
  duration: 2.2 + (i % 5) * 0.25,
  size: 6 + (i % 4) * 2,
  color: COLORS[i % COLORS.length],
}));

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** A one-off confetti burst over the page. Skipped for anyone who prefers reduced motion. */
export default function Confetti() {
  const reducedMotion = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true
  );
  if (reducedMotion) return null;

  return (
    <div aria-hidden="true" data-testid="confetti" className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      {PIECES.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.6,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
