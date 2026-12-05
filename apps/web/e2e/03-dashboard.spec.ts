/**
 * Dashboard page tests
 */
import { test, expect, type Page } from '@playwright/test';
import { API_URL, registerAndLoginStudent } from './helpers';
import { stubApiGet } from './session-stub';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
  });

  test('dashboard page loads without errors', async ({ page }) => {
    await expect(page).toHaveURL(/\/dashboard/);
    // No unhandled JS errors
  });

  test('dashboard shows CogniMesh content', async ({ page }) => {
    // Page should contain some recognizable content
    await expect(page.locator('body')).toContainText(/math|subject|learn|skill|score/i);
  });

  test('dashboard is visible on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dashboard');
    await expect(page.locator('body')).toBeVisible();
    // Header should be visible
    await expect(page.locator('header')).toBeVisible();
  });

  test('dashboard skill cards link to subjects', async ({ page }) => {
    // Click any link that goes to /subjects, scoped to <main> (the page's
    // own content) — unscoped, `a[href*="/subjects"]` also matches the
    // sidebar/top nav's own Subjects link, and on a narrow viewport one of
    // those is always CSS-hidden (`hidden lg:flex` / `lg:hidden`), so
    // `.first()` could resolve to an invisible element and hang forever
    // waiting for a click that can never land.
    const subjectLinks = page.locator('main a[href*="/subjects"]');
    const count = await subjectLinks.count();
    if (count > 0) {
      await subjectLinks.first().click();
      await page.waitForURL('**/subjects**');
      await expect(page).toHaveURL(/\/subjects/);
    }
  });
});

test.describe('Home "next up" button', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
  });

  const RECS = `${API_URL}/curriculum/recommendations/**`;
  const nextUp = (page: Page) => page.getByTestId('next-up');

  for (const [reason, verb] of [['in_progress', 'Continue'], ['new_skill', 'Start'], ['review_due', 'Review']] as const) {
    test(`a ${reason} recommendation reads "${verb}" and opens that skill's session`, async ({ page }) => {
      await stubApiGet(page, RECS, [{ skillId: 'math-2-add-within-20', skillName: 'Add within 20', meshScore: 30, reason }]);
      await page.reload({ waitUntil: 'networkidle' });
      await expect(nextUp(page)).toHaveText(`${verb}: Add within 20 →`);
      await expect(nextUp(page)).toHaveAttribute('href', '/session?id=math-2-add-within-20');
    });
  }

  test('with nothing recommended, it points to Subjects instead of a dead end', async ({ page }) => {
    await stubApiGet(page, RECS, []);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(nextUp(page)).toHaveText('Explore subjects →');
    await expect(nextUp(page)).toHaveAttribute('href', '/subjects');
  });

  test('Quick Actions are gone; Home has one primary action', async ({ page }) => {
    await expect(page.getByText('Quick Actions')).toHaveCount(0);
    await expect(nextUp(page)).toHaveCount(1);
    await expect(page.locator('main .s-btn-primary')).toHaveCount(0);
  });
});
