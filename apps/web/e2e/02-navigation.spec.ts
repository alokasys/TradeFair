/**
 * Navigation tests
 * Covers: bottom nav, side nav, top nav, active states, page loads
 */
import { test, expect } from '@playwright/test';
import { registerAndLoginStudent } from './helpers';

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
  });

  // ── Desktop side nav ──────────────────────────────────────────
  test('side nav is visible on desktop and has key links', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const nav = page.locator('aside');
    await expect(nav).toBeVisible();
    // Scoped to the <nav> inside <aside> — the sidebar's user-card also has
    // its own "View Profile →" link with the same href, outside <nav>.
    const links = nav.locator('nav');
    await expect(links.getByText('Subjects')).toBeVisible();
    await expect(links.getByText('Awards')).toBeVisible();
    await expect(links.getByText('Progress')).toBeVisible();
    await expect(links.getByText('Profile')).toBeVisible();
  });

  test('side nav Profile link navigates to /profile', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('aside nav').getByText('Profile').click();
    await page.waitForURL('**/profile');
    await expect(page).toHaveURL(/\/profile/);
  });

  test('side nav Subjects link navigates to /subjects', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('aside nav').getByText('Subjects').click();
    await page.waitForURL('**/subjects');
    await expect(page).toHaveURL(/\/subjects/);
  });

  test('side nav active state: Profile link is highlighted when on /profile', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/profile');
    // Active links get a `shadow-sm` + theme-colored background/text that
    // isn't there in the muted-gray inactive state (checked, not the exact
    // color, since the active color is now theme-dependent — see the
    // student theme picker in Profile → Appearance).
    const profileLink = page.locator('aside nav a[href="/profile"]');
    await expect(profileLink).toHaveClass(/shadow-sm/);
    await expect(profileLink).not.toHaveClass(/text-student-muted/);

    const homeLink = page.locator('aside nav a[href="/dashboard"]');
    await expect(homeLink).not.toHaveClass(/shadow-sm/);
    await expect(homeLink).toHaveClass(/text-student-muted/);
  });

  // ── Tablets ───────────────────────────────────────────────────
  // An iPad held upright (810px) gets the phone's top and bottom bars, so
  // the page keeps its full width; turned sideways (1080px) it gets the sidebar.
  test('an upright iPad gets the bottom nav, a sideways one the sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 810, height: 1080 });
    await expect(page.locator('aside')).toBeHidden();
    await expect(page.locator('nav[data-fixed-bar]')).toBeVisible();

    await page.setViewportSize({ width: 1080, height: 810 });
    await expect(page.locator('aside')).toBeVisible();
  });

  // ── Mobile bottom nav ─────────────────────────────────────────
  test('bottom nav is visible on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const bottomNav = page.locator('nav').last();
    await expect(bottomNav).toBeVisible();
  });

  test('mobile bottom nav Settings tab navigates to /profile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // Find Settings link in bottom nav
    const settingsLink = page.locator('a[href="/profile"]').last();
    await expect(settingsLink).toBeVisible();
    await settingsLink.click();
    await page.waitForURL('**/profile');
    await expect(page).toHaveURL(/\/profile/);
  });

  test('mobile bottom nav Lessons tab navigates to /subjects', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const lessonsLink = page.locator('a[href="/subjects"]').last();
    await expect(lessonsLink).toBeVisible();
    await lessonsLink.click();
    await page.waitForURL('**/subjects');
    await expect(page).toHaveURL(/\/subjects/);
  });

  // ── Top nav (mobile) ──────────────────────────────────────────
  test('mobile top nav shows CogniMesh logo', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('header').getByText('CogniMesh')).toBeVisible();
  });

  test('mobile top nav account icon links to /profile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // account_circle icon is wrapped in a Link to /profile
    const profileIconLink = page.locator('header a[href="/profile"]');
    await expect(profileIconLink).toBeVisible();
    await profileIconLink.click();
    await page.waitForURL('**/profile');
    await expect(page).toHaveURL(/\/profile/);
  });
});
