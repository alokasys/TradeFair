'use client';

import { useEffect } from 'react';

const GAP = 16;

/**
 * Keeps a keyboard-focused control clear of the fixed top and bottom bars
 * (WCAG 2.4.11). Safari ignores scroll-padding when the control is already
 * inside the viewport, so one sitting under a bar stayed hidden.
 *
 * Keyboard focus only: scrolling mid-tap moves the button out from under the
 * finger and the tap is lost. Controls taller than the space between the bars
 * are left alone, since no scroll could clear them.
 */
export default function KeepFocusClear() {
  useEffect(() => {
    function onFocusIn(e: FocusEvent) {
      const el = e.target;
      if (!(el instanceof HTMLElement) || !el.matches(':focus-visible')) return;

      const bars = [...document.querySelectorAll<HTMLElement>('[data-fixed-bar]')]
        .filter((bar) => !bar.contains(el))
        .map((bar) => bar.getBoundingClientRect())
        .filter((b) => b.height > 0);
      const top = Math.max(0, ...bars.filter((b) => b.top <= 0).map((b) => b.bottom));
      const bottom = Math.min(window.innerHeight, ...bars.filter((b) => b.bottom >= window.innerHeight).map((b) => b.top));

      const r = el.getBoundingClientRect();
      if (r.height > bottom - top - 2 * GAP) return;
      if (r.bottom > bottom) window.scrollBy(0, r.bottom - bottom + GAP);
      else if (r.top < top) window.scrollBy(0, r.top - top - GAP);
    }
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, []);
  return null;
}
