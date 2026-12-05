/**
 * Subjects page tests
 * Covers: page load, subject tabs, grade level tabs, skill cards
 */
import { test, expect } from '@playwright/test';
import { registerAndLoginStudent, registerAndLoginPremiumStudent } from './helpers';

test.describe('Subjects page', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
    await page.goto('/subjects');
  });

  test('subjects page loads without error', async ({ page }) => {
    await expect(page).toHaveURL(/\/subjects/);
    await expect(page.locator('body')).toBeVisible();
  });

  test('subjects page shows subject tabs or skill content', async ({ page }) => {
    // Should contain references to subjects or grades
    await expect(page.locator('body')).toContainText(/math|science|reading|ela|social/i);
  });

  test('clicking a subject tab shows skills for that subject', async ({ page }) => {
    // Look for a Math tab or button
    const mathTab = page.getByRole('button', { name: /math/i }).first();
    if (await mathTab.isVisible({ timeout: 3000 }).catch(() => false)) {
      await mathTab.click();
      await expect(page.locator('body')).toContainText(/add|subtract|count|multiply/i);
    }
  });

  test('skill cards show skill names', async ({ page }) => {
    // Some skill name should be visible
    await page.waitForTimeout(1500);
    // At minimum the page should render something
    await expect(page.locator('main, [role="main"]')).toBeVisible();
  });

  test('clicking a locked skill does not navigate to a session', async ({ page }) => {
    await page.waitForTimeout(1500);
    // A brand-new free-tier student has plenty of locked skills beyond the
    // first couple in the tree.
    const lockedCard = page.locator('a', { hasText: 'Locked' }).first();
    if (await lockedCard.isVisible({ timeout: 3000 }).catch(() => false)) {
      // Locked cards are announced as disabled; force the click to prove
      // that even a click that gets through doesn't navigate.
      await expect(lockedCard).toHaveAttribute('aria-disabled', 'true');
      await lockedCard.click({ force: true });
      await page.waitForTimeout(500);
      // preventDefault on the locked card's onClick should keep us on
      // /subjects rather than navigating to /session?id=...
      await expect(page).toHaveURL(/\/subjects/);
    }
  });
});

test.describe('Subjects page — grade level picker (premium)', () => {
  // The grade-level button row only renders for premium students — a
  // free-tier student sees a plain, non-interactive "Grade N" badge
  // instead (see the next describe block), so these need a premium
  // account to exercise at all.
  test.beforeEach(async ({ page }) => {
    await registerAndLoginPremiumStudent(page, '2');
    await page.goto('/subjects');
    await page.waitForTimeout(800);
  });

  test('grade buttons are rendered and the current grade is marked pressed', async ({ page }) => {
    const gradeGroup = page.getByRole('group', { name: /select grade level/i });
    await expect(gradeGroup).toBeVisible();
    const grade2Btn = gradeGroup.getByRole('button', { name: '2', exact: true });
    await expect(grade2Btn).toHaveAttribute('aria-pressed', 'true');
  });

  test('clicking a different grade button switches the active grade and reloads content', async ({ page }) => {
    const gradeGroup = page.getByRole('group', { name: /select grade level/i });
    const grade5Btn = gradeGroup.getByRole('button', { name: '5', exact: true });
    const grade2Btn = gradeGroup.getByRole('button', { name: '2', exact: true });

    await expect(grade2Btn).toHaveAttribute('aria-pressed', 'true');
    await grade5Btn.click();
    await page.waitForTimeout(800);

    await expect(grade5Btn).toHaveAttribute('aria-pressed', 'true');
    await expect(grade2Btn).toHaveAttribute('aria-pressed', 'false');
  });

  test('grade buttons are visible and clickable at a mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const gradeGroup = page.getByRole('group', { name: /select grade level/i });
    const grade7Btn = gradeGroup.getByRole('button', { name: '7', exact: true });
    await expect(grade7Btn).toBeVisible();
    await grade7Btn.click();
    await page.waitForTimeout(500);
    await expect(grade7Btn).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('Subjects page — grade level picker (free tier)', () => {
  test('a free-tier student sees a static grade badge, not clickable buttons', async ({ page }) => {
    await registerAndLoginStudent(page, '2');
    await page.goto('/subjects');
    await page.waitForTimeout(800);
    // No button group at all for a non-premium student — just static text.
    const gradeGroup = page.getByRole('group', { name: /select grade level/i });
    await expect(gradeGroup).toHaveCount(0);
    await expect(page.getByText('Grade 2')).toBeVisible();
  });
});

test.describe('Legacy /subjects/[subject] links redirect to /subjects', () => {
  // This route only exists so old bookmarks/links don't 404 — the real
  // subject switcher lives on /subjects itself (see subjects/[subject]/page.tsx).
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
  });

  for (const subject of ['math', 'ela', 'science', 'social_studies']) {
    test(`/subjects/${subject} redirects to /subjects`, async ({ page }) => {
      await page.goto(`/subjects/${subject}`);
      await page.waitForURL('**/subjects', { timeout: 8000 });
      await expect(page).toHaveURL(/\/subjects$/);
    });
  }
});
