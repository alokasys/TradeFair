/**
 * Session (learning loop) tests.
 *
 * Covers the real regression scenarios found and fixed 2026-09-10 (see
 * CHANGES.md): a session getting stuck when a skill's question pool runs
 * out before the normal completion thresholds, XP not actually being
 * persisted despite the UI showing it was earned, and the session-start
 * race that could crash the whole page.
 *
 * Uses skills with only a handful of seeded questions on purpose — small
 * pools are what exercise the pool-exhaustion completion path.
 *
 * SCARCE_SKILL_ID must stay genuinely scarce (≤ ~5 questions, all
 * multiple_choice/true_false so answerUntilComplete's plain tile-click
 * works — a single fill_blank stalls it on a text box; that is how
 * ela-7-character-development broke these tests). The ongoing content-bank widening effort (see CHANGES.md,
 * "push toward 1500/subject") grows skills' question counts over time —
 * math-2-subtract-within-20 was 3 questions when this file was written
 * and silently grew to 85 as grade-2 math was widened, which broke every
 * test below it (answerUntilComplete's default 8-question cap stopped
 * being enough to either exhaust the pool or reliably hit mesh mastery).
 * If this skill ever gets widened too, re-pick one of comparable size
 * from a part of the curriculum the widening pass hasn't reached yet.
 */
import { type Page, expect, test } from '@playwright/test';
import { API_URL, registerAndLoginStudent } from './helpers';

const SCARCE_SKILL_ID = 'ela-6-summarizing'; // 3 seeded questions, all multiple_choice (checked 2026-10-15)
// 19 seeded questions: 15 multiple_choice, 1 true_false, and exactly one
// each of multi_select, ordering, and matching — the three question types
// that used to fall through to a blank free-text input with no visible
// choices at all (see CHANGES.md).
const SHAPES_SKILL_ID = 'math-1-shapes-2d-3d';

/**
 * Answers every question in the current session until it completes,
 * handling all the ways a session can end or continue: the wrong-answer
 * modal's "Next Question"/"See Results" button, the correct-answer pop-up
 * (which auto-advances on its own after a short delay — no click needed),
 * or the final answer jumping straight to the complete screen when the
 * question pool runs out.
 */
async function answerUntilComplete(page: Page, maxQuestions = 8) {
  for (let i = 0; i < maxQuestions; i++) {
    if (await page.getByText('Session Complete!').isVisible().catch(() => false)) return;

    await page.locator('.answer-tile').first().click();
    await page.getByRole('button', { name: /submit answer/i }).click();

    await Promise.race([
      page.getByRole('button', { name: /next question|see results/i }).waitFor({ timeout: 10_000 }),
      page.getByText('Correct!', { exact: true }).waitFor({ timeout: 10_000 }),
      page.getByText('Session Complete!').waitFor({ timeout: 10_000 }),
    ]);

    const nextBtn = page.getByRole('button', { name: /next question|see results/i });
    if (await nextBtn.isVisible().catch(() => false)) {
      await nextBtn.click();
    } else if (await page.getByText('Correct!', { exact: true }).isVisible().catch(() => false)) {
      // The correct-answer pop-up closes itself: wait that out instead of clicking.
      await page.getByText('Correct!', { exact: true }).waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => {});
    }
  }
}

test.describe('Practice session', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
  });

  test('starting a session shows a real question, not a crash or infinite loading', async ({ page }) => {
    await page.goto(`/session?id=${SCARCE_SKILL_ID}`);
    await expect(page.locator('.s-card h2')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.answer-tile').first()).toBeVisible();
    await expect(page.getByText('Oops! Something broke')).toHaveCount(0);
  });

  test('exhausting a scarce skill reaches a clean completion screen with real stats', async ({ page }) => {
    await page.goto(`/session?id=${SCARCE_SKILL_ID}`);
    await answerUntilComplete(page);

    await expect(page.getByText('Session Complete!')).toBeVisible({ timeout: 10_000 });
    // Regression: before the fix, running out of questions left
    // sessionComplete: false with no finalStats, and the frontend's
    // fallback showed this screen with a blank detail card and 0% stats.
    await expect(page.getByText('Questions answered')).toBeVisible();
    await expect(page.getByText('Oops! Something broke')).toHaveCount(0);
  });

  test('XP shown on the complete screen is actually persisted, not just displayed', async ({ page }) => {
    await page.goto(`/session?id=${SCARCE_SKILL_ID}`);
    await answerUntilComplete(page);
    await expect(page.getByText('Session Complete!')).toBeVisible({ timeout: 10_000 });

    const xpCardText = await page.locator('.grid-cols-3 > div').nth(2).innerText();
    const shownAmount = parseInt(xpCardText.match(/\+(\d+)/)?.[1] ?? '0', 10);
    expect(shownAmount).toBeGreaterThan(0); // completion bonus alone guarantees this

    const stats = await page.evaluate(async (apiUrl) => {
      const meRes = await fetch(`${apiUrl}/auth/me`, { credentials: 'include' });
      const me = (await meRes.json()).data;
      const statsRes = await fetch(`${apiUrl}/gamification/students/${me.studentId}/stats`, { credentials: 'include' });
      return (await statsRes.json()).data;
    }, API_URL);

    expect(stats.xpTotal).toBe(shownAmount);
  });

  test('the "Next" skill CTA on the complete screen never leads to an uncaught crash', async ({ page }) => {
    await page.goto(`/session?id=${SCARCE_SKILL_ID}`);
    await answerUntilComplete(page);
    await expect(page.getByText('Session Complete!')).toBeVisible({ timeout: 10_000 });

    const nextSkillLink = page.locator('a:has-text("Next:")');
    if (await nextSkillLink.count() > 0) {
      await nextSkillLink.click();
      await page.waitForTimeout(1500);
      // Either a real question loads or a clean in-app "Could not start
      // session" error — never Next.js's global crash boundary.
      await expect(page.getByText('Oops! Something broke')).toHaveCount(0);
    }
  });

  test('clicking Hint reveals hint text, and clicking again hides it', async ({ page }) => {
    await page.goto(`/session?id=${SCARCE_SKILL_ID}`);
    await expect(page.locator('.answer-tile').first()).toBeVisible({ timeout: 10_000 });

    // The button's own accessible name is "💡 Hint" / "💡 Hide hint" (the
    // emoji is part of its text content, and matches the hint content
    // block's own "💡 Hint" label too) — assert on the hint body text
    // instead, which only exists once the hint is actually shown.
    const hintBody = page.getByText('Read the question carefully');
    const hintBtn = page.getByRole('button', { name: /hint/i }).filter({ hasNotText: 'Hide' });
    await expect(hintBtn).toBeVisible();
    await expect(hintBody).toHaveCount(0);

    await hintBtn.click();
    await expect(hintBody).toBeVisible();
    const hideBtn = page.getByRole('button', { name: /hide hint/i });
    await expect(hideBtn).toBeVisible();

    await hideBtn.click();
    await expect(hintBody).toHaveCount(0);
    await expect(hintBtn).toBeVisible();
  });

  test('Practice Again resets to a fresh question, even though the URL does not change', async ({ page }) => {
    await page.goto(`/session?id=${SCARCE_SKILL_ID}`);
    await answerUntilComplete(page);
    await expect(page.getByText('Session Complete!')).toBeVisible({ timeout: 10_000 });

    const urlBefore = page.url();
    await page.getByRole('link', { name: /Practice Again/i }).click();
    await page.waitForTimeout(1000);

    // Practice Again links to the same URL (?id=<skillId>) it's already
    // on — Next.js's App Router doesn't remount a page component just
    // because a Link target matches the current route, so this only works
    // if the click handler resets in-memory state directly rather than
    // relying on navigation alone to do it.
    expect(page.url()).toBe(urlBefore);
    await expect(page.getByText('Session Complete!')).toHaveCount(0);
    await expect(page.locator('.answer-tile').first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Could not start session')).toHaveCount(0);
  });

  test('reloading a session page twice quickly does not crash (session-start race)', async ({ page }) => {
    await page.goto(`/session?id=${SCARCE_SKILL_ID}`);
    await page.reload();
    await page.waitForTimeout(500);
    await expect(page.getByText('Oops! Something broke')).toHaveCount(0);
    await expect(page.locator('.s-card h2').or(page.getByText('Could not start session'))).toBeVisible({
      timeout: 10_000,
    });
  });
});

test.describe('multi_select / ordering / matching question rendering', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
  });

  /**
   * Regression test: multi_select, ordering, and matching questions used to
   * render as a blank free-text <input> with no visible choices at all,
   * because the frontend only recognized multiple_choice/true_false as
   * having options. Deliberately answers every plain MC/TF question WRONG
   * (second tile, not first) to suppress meshScore growth — this skill has
   * only 19 questions total, less than the 20-question session cap, so as
   * long as the session doesn't complete early on mesh mastery, it must
   * exhaust the whole pool and hit all three special types along the way.
   */
  test('each special question type shows real, interactive choices — never a blank text box', async ({ page }) => {
    // Up to 19 full answer round-trips against a real dev server push this
    // right up against Playwright's 30s default — it was observed timing
    // out (and reporting a red-herring "element is not stable" mid-retry)
    // on a slow run, not because anything was actually wrong.
    test.setTimeout(60_000);
    await page.goto(`/session?id=${SHAPES_SKILL_ID}`);
    await expect(page.locator('.s-card h2')).toBeVisible({ timeout: 10_000 });

    const seenTypes = new Set<string>();

    for (let i = 0; i < 19; i++) {
      if (await page.getByText('Session Complete!').isVisible().catch(() => false)) break;

      // The core regression check, on every single question: the
      // free-response box must never appear unless the question is
      // actually fill_blank, and this skill has none.
      await expect(page.locator('input[type="text"]')).toHaveCount(0);

      const isMultiSelect = await page.getByTestId('multi-select-group').isVisible().catch(() => false);
      const isOrdering = await page.getByTestId('ordering-group').isVisible().catch(() => false);
      const isMatching = await page.getByTestId('matching-group').isVisible().catch(() => false);

      if (isMultiSelect) {
        seenTypes.add('multi_select');
        await page.getByTestId('multi-select-group').locator('.answer-tile').first().click();
      } else if (isOrdering) {
        seenTypes.add('ordering');
        const paletteCount = await page.getByTestId('ordering-palette').locator('.answer-tile').count();
        for (let p = 0; p < paletteCount; p++) {
          await page.getByTestId('ordering-palette').locator('.answer-tile').first().click();
        }
        await expect(page.getByTestId('ordering-palette').locator('.answer-tile')).toHaveCount(0);
      } else if (isMatching) {
        seenTypes.add('matching');
        const pairCount = await page.getByTestId('matching-left').locator('.answer-tile').count();
        for (let p = 0; p < pairCount; p++) {
          await page.getByTestId('matching-left').locator('.answer-tile').nth(p).click();
          await page.getByTestId('matching-right').locator('.answer-tile:not([disabled])').first().click();
        }
      } else {
        // Plain multiple_choice/true_false: pick the second tile, i.e.
        // deliberately wrong, to keep meshScore from hitting the
        // early-completion threshold before the pool is exhausted.
        const tiles = page.locator('.answer-tile');
        const tileCount = await tiles.count();
        await tiles.nth(tileCount > 1 ? 1 : 0).click();
      }

      await expect(page.getByRole('button', { name: /submit answer/i })).toBeEnabled();
      await page.getByRole('button', { name: /submit answer/i }).click();

      await Promise.race([
        page.getByRole('button', { name: /next question|see results/i }).waitFor({ timeout: 10_000 }),
        page.getByText('Correct!', { exact: true }).waitFor({ timeout: 10_000 }),
        page.getByText('Session Complete!').waitFor({ timeout: 10_000 }),
      ]);

      const nextBtn = page.getByRole('button', { name: /next question|see results/i });
      if (await nextBtn.isVisible().catch(() => false)) {
        await nextBtn.click();
      } else if (await page.getByText('Correct!', { exact: true }).isVisible().catch(() => false)) {
        await page.getByText('Correct!', { exact: true }).waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => {});
      }
    }

    expect([...seenTypes].sort()).toEqual(['matching', 'multi_select', 'ordering']);
  });
});
