/**
 * Awards, Backpack, and Progress page smoke tests
 */
import { test, expect } from '@playwright/test';
import { registerAndLoginStudent } from './helpers';

test.describe('Awards page', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
    await page.goto('/awards');
  });

  test('awards page loads', async ({ page }) => {
    await expect(page).toHaveURL(/\/awards/);
    await expect(page.locator('main')).toBeVisible();
  });

  test('awards page shows title or badge content', async ({ page }) => {
    await expect(page.locator('body')).toContainText(/award|badge|trophy|earned/i);
  });
});

test.describe('Backpack page', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
  });

  // /backpack was consolidated into /awards — this route only exists as a
  // redirect for old links/bookmarks (see backpack/page.tsx).
  test('backpack page redirects to /awards', async ({ page }) => {
    await page.goto('/backpack');
    await page.waitForURL('**/awards', { timeout: 8000 });
    await expect(page).toHaveURL(/\/awards$/);
  });
});

test.describe('Progress page', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
    await page.goto('/progress');
  });

  test('progress page loads', async ({ page }) => {
    await expect(page).toHaveURL(/\/progress/);
    await expect(page.locator('main')).toBeVisible();
  });

  test('progress page shows skill or score information', async ({ page }) => {
    await expect(page.locator('body')).toContainText(/progress|score|skill|level|mastery/i);
  });
});
