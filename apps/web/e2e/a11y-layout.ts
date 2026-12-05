import type { Page } from '@playwright/test';

/**
 * Checks axe can't do: text contrast over CSS gradients (axe skips those),
 * reflow at 320 CSS px with no horizontal scrolling (WCAG 1.4.10), and no
 * text clipped once WCAG 1.4.12's text-spacing overrides are applied.
 * Returns one human-readable line per problem.
 */
export async function layoutProblems(page: Page): Promise<string[]> {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(1200);

  // Text over gradients: worst contrast of each text element against every stop of the gradient behind it.
  const gradient = await page.evaluate(() => {
    const parse = (s: string) => [...s.matchAll(/rgba?\(([^)]+)\)|color\(srgb ([^)]+)\)/g)].map((m) => {
      if (m[1]) return m[1].split(',').map((x) => parseFloat(x));
      const [rgb, alpha] = m[2]!.split('/');
      return [...rgb!.trim().split(/\s+/).map((x) => parseFloat(x) * 255), alpha ? parseFloat(alpha) : 1];
    });
    const lum = (c: number[]) => {
      const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
    const over = (fg: number[], bg: number[]) => { const a = fg[3] ?? 1; return [0, 1, 2].map((i) => a * fg[i]! + (1 - a) * bg[i]!); };
    const res: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set<Element>();
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement;
      if (!el || seen.has(el) || !walker.currentNode.textContent?.trim()) continue;
      seen.add(el);
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || el.closest('[aria-hidden="true"], .sr-only') || el.getClientRects().length === 0) continue;
      let anc: Element | null = el; let stops: number[][] = [];
      while (anc) {
        const a = getComputedStyle(anc);
        if (a.backgroundImage.includes('gradient')) { stops = parse(a.backgroundImage).filter((c) => (c[3] ?? 1) > 0.5); break; }
        if (a.backgroundColor && !a.backgroundColor.endsWith(', 0)') && a.backgroundColor !== 'transparent') break;
        anc = anc.parentElement;
      }
      if (!stops.length) continue;
      const toRgb = (c: string) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d')!; x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0]!, d[1]!, d[2]!, d[3]! / 255]; };
      if (/\p{Extended_Pictographic}/u.test(walker.currentNode.textContent ?? '') && !/[a-z0-9]/i.test(walker.currentNode.textContent ?? '')) continue;
      const fg = parse(cs.color)[0] ?? toRgb(cs.color);
      if (!fg) { res.push(`unparsed color ${cs.color}`); continue; }
      const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && parseInt(cs.fontWeight) >= 700);
      const worst = Math.min(...stops.map((s) => ratio(over(fg, s), s)));
      if (worst < (large ? 3 : 4.5)) res.push(`${worst.toFixed(2)}:1 "${walker.currentNode.textContent.trim().slice(0, 40)}" <${el.tagName.toLowerCase()} class="${el.className.toString().slice(0, 70)}">`);
    }
    return res;
  });

  // Reflow at 320 CSS px: no horizontal scrolling.
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 640 });
  await page.waitForTimeout(600);
  const reflow = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const overflow = document.documentElement.scrollWidth - w;
    const culprits = overflow > 1
      ? [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > w + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed'; })
          .slice(0, 5).map((e) => `<${e.tagName.toLowerCase()} class="${e.className.toString().slice(0, 60)}"> right=${Math.round(e.getBoundingClientRect().right)}`)
      : [];
    return { overflowPx: overflow, culprits };
  });

  // Text spacing overrides (1.4.12): nothing gets clipped.
  const spacing = await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }' });
  await page.waitForTimeout(400);
  const clipped = await page.evaluate(() => {
    const res: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const t = walker.currentNode; const txt = t.textContent?.trim(); const el = t.parentElement;
      if (!txt || !el || el.closest('.sr-only, [aria-hidden="true"]')) continue;
      const r = document.createRange(); r.selectNodeContents(t);
      const rects = [...r.getClientRects()]; if (!rects.length) continue;
      let a: Element | null = el.parentElement;
      while (a && a !== document.body) {
        const cs = getComputedStyle(a);
        if (['hidden', 'clip'].includes(cs.overflowX) || ['hidden', 'clip'].includes(cs.overflowY) || cs.webkitLineClamp !== 'none') {
          const box = a.getBoundingClientRect();
          // A book page ([data-paged]) shows one column of a wider flow: text on
          // other pages lies wholly beside it, but none may be cut at its edges.
          const paged = a.hasAttribute('data-paged');
          const out = rects.some((q) =>
            q.bottom > box.bottom + 1 || q.top < box.top - 1 ||
            (paged ? (q.left < box.right - 1 && q.right > box.right + 1) || (q.left < box.left - 1 && q.right > box.left + 1) : q.right > box.right + 1));
          if (out) res.push(`"${txt.slice(0, 40)}" clipped by <${a.tagName.toLowerCase()} class="${a.className.toString().slice(0, 50)}">`);
          break;
        }
        a = a.parentElement;
      }
    }
    return res.slice(0, 8);
  });
  await spacing.evaluate((el) => (el as Element).remove());
  await page.setViewportSize(size);
  return [
    ...gradient.map((g) => `gradient contrast ${g}`),
    ...(reflow.overflowPx > 1 ? [`horizontal scroll at 320px (${reflow.overflowPx}px) ${reflow.culprits.join(', ')}`] : []),
    ...clipped.map((c) => `text spacing: ${c}`),
  ];
}
