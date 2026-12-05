/**
 * Profile page tests
 * Covers: page load, display name edit, toggle preferences, sign out
 */
import { type Page, test, expect } from '@playwright/test';
import { API_URL, BASE_URL, registerAndLoginStudent, type TestStudent } from './helpers';

// PrefRow's toggle button is a sibling of the label's own parent div, not a
// child of it — scope to the whole row (icon + label + toggle) by class
// instead of walking up from the label text.
function prefRow(page: Page, label: string) {
  return page.locator('div.flex.items-center.gap-4.py-3', { hasText: label });
}

test.describe('Profile page', () => {
  let student: TestStudent;

  test.beforeEach(async ({ page }) => {
    student = await registerAndLoginStudent(page);
    await page.goto('/profile');
  });

  test('profile page loads and shows user email', async ({ page }) => {
    await expect(page).toHaveURL(/\/profile/);
    // The email appears twice (hero section + Account detail row).
    await expect(page.getByText(student.email).first()).toBeVisible({ timeout: 5000 });
  });

  test('profile page shows role badge', async ({ page }) => {
    const badge = page.locator('span:has-text("student"), span:has-text("teacher")');
    await expect(badge.first()).toBeVisible({ timeout: 5000 });
  });

  test('avatar shows first letter of display name', async ({ page }) => {
    // The avatar div contains a single character
    const avatar = page.locator('div[style*="gradient"]').first();
    await expect(avatar).toBeVisible({ timeout: 5000 });
    const text = await avatar.textContent();
    expect(text?.trim().length).toBe(1);
  });

  test('clicking edit icon shows name input', async ({ page }) => {
    // Wait for user data to load
    await page.waitForTimeout(1000);
    const editBtn = page.locator('button[aria-label="Edit display name"]').first();
    await expect(editBtn).toBeVisible({ timeout: 5000 });
    await editBtn.click();
    // Name input should appear — no explicit type="text" attribute in the
    // markup (the implicit default), so an attribute selector won't match it.
    const nameInput = page.locator('input').first();
    await expect(nameInput).toBeVisible();
  });

  test('display name edit: type new name and save', async ({ page }) => {
    await page.waitForTimeout(1000);
    const editBtn = page.locator('button[aria-label="Edit display name"]').first();
    await editBtn.click();

    const nameInput = page.locator('input').first();
    await nameInput.clear();
    await nameInput.fill('TestName');

    // Click Save
    await page.getByRole('button', { name: 'Save' }).first().click();

    // The new name should appear
    await expect(page.getByText('TestName').first()).toBeVisible({ timeout: 3000 });
  });

  test('a saved name is still there when signing in fresh, as on another device', async ({ page, browser }) => {
    await page.locator('button[aria-label="Edit display name"]').first().click();
    await page.locator('input').first().fill('Captain Ava');
    await page.getByRole('button', { name: 'Save' }).first().click();
    await expect(page.getByRole('heading', { name: 'Captain Ava' })).toBeVisible();

    // New cookies and empty localStorage: the name can only come from the server.
    const device = await browser.newContext();
    const other = await device.newPage();
    const login = await other.request.post(`${API_URL}/auth/login`, { data: { email: student.email, password: student.password } });
    expect(login.ok()).toBe(true);
    await other.goto(`${BASE_URL}/profile`);
    await expect(other.getByRole('heading', { name: 'Captain Ava' })).toBeVisible({ timeout: 10_000 });
    await other.goto(`${BASE_URL}/dashboard`);
    await expect(other.getByRole('heading', { name: /Captain Ava/ })).toBeVisible({ timeout: 10_000 });
    await device.close();
  });

  test("a save that fails says so, and the name isn't kept", async ({ page }) => {
    await page.route('**/auth/me', (route) =>
      route.request().method() === 'PATCH'
        ? route.fulfill({ status: 503, contentType: 'application/json', body: '{}' })
        : route.continue()
    );
    await page.locator('button[aria-label="Edit display name"]').first().click();
    await page.locator('input').first().fill('Never Saved');
    await page.getByRole('button', { name: 'Save' }).first().click();

    await expect(page.getByRole('alert').filter({ hasText: "Your name wasn't saved" })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).first().click();
    await expect(page.getByRole('heading', { name: 'Never Saved' })).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('mindmesh_display_name'))).not.toBe('Never Saved');
  });

  test('display name edit: cancel restores original name', async ({ page }) => {
    await page.waitForTimeout(1000);
    const editBtn = page.locator('button[aria-label="Edit display name"]').first();
    await editBtn.click();

    // Get original value
    const nameInput = page.locator('input').first();
    const originalName = await nameInput.inputValue();

    await nameInput.clear();
    await nameInput.fill('ShouldNotSave');
    await page.getByRole('button', { name: 'Cancel' }).first().click();

    // The nav's greeting has the same name but is hidden on phones, so check the profile's own heading.
    await expect(page.getByRole('heading', { name: originalName })).toBeVisible({ timeout: 3000 });
    await expect(page.getByText('ShouldNotSave')).toHaveCount(0);
  });

  test('Sound effects toggle click changes state', async ({ page }) => {
    const toggle = prefRow(page, 'Sound effects').locator('button');
    await expect(toggle).toBeVisible({ timeout: 5000 });

    const initialClass = await toggle.getAttribute('class');
    await toggle.click();
    const newClass = await toggle.getAttribute('class');

    // Class should have changed (background color toggle)
    expect(newClass).not.toBe(initialClass);
  });

  test('Celebration animations toggle works', async ({ page }) => {
    const toggle = prefRow(page, 'Celebration animations').locator('button');
    await expect(toggle).toBeVisible({ timeout: 5000 });
    const before = await toggle.getAttribute('class');
    await toggle.click();
    const after = await toggle.getAttribute('class');
    expect(after).not.toBe(before);
  });

  test('Show hint toggle works', async ({ page }) => {
    const toggle = prefRow(page, 'Show hint').locator('button');
    await expect(toggle).toBeVisible({ timeout: 5000 });
    await toggle.click();
    // No error thrown
  });

  test('High contrast toggle works', async ({ page }) => {
    const toggle = prefRow(page, 'High contrast').locator('button');
    await expect(toggle).toBeVisible({ timeout: 5000 });
    await toggle.click();
    // No error thrown
  });

  test('Weekly progress email toggle works', async ({ page }) => {
    const toggle = prefRow(page, 'Weekly progress').locator('button');
    await expect(toggle).toBeVisible({ timeout: 5000 });
    await toggle.click();
  });

  test('theme picker shows Galaxy Quest selected by default', async ({ page }) => {
    const galaxyBtn = page.getByRole('button', { name: /Galaxy Quest/i });
    await expect(galaxyBtn).toBeVisible({ timeout: 5000 });
    await expect(galaxyBtn).toHaveAttribute('aria-pressed', 'true');
  });

  test('clicking a theme swatch selects it and re-colors the app chrome', async ({ page }) => {
    const galaxyBtn = page.getByRole('button', { name: /Galaxy Quest/i });
    const oceanBtn = page.getByRole('button', { name: /Ocean Wave/i });
    await expect(oceanBtn).toBeVisible({ timeout: 5000 });

    const primaryBefore = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--s-primary').trim()
    );

    await oceanBtn.click();
    await page.waitForTimeout(300);

    await expect(oceanBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(galaxyBtn).toHaveAttribute('aria-pressed', 'false');

    const primaryAfter = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--s-primary').trim()
    );
    expect(primaryAfter).not.toBe(primaryBefore);
  });

  test('theme selection persists across a reload with no flash of the wrong theme', async ({ page }) => {
    const sunsetBtn = page.getByRole('button', { name: /Sunset Blaze/i });
    await expect(sunsetBtn).toBeVisible({ timeout: 5000 });
    await sunsetBtn.click();
    await page.waitForTimeout(300);

    const stored = await page.evaluate(() => localStorage.getItem('mindmesh_theme'));
    expect(stored).toBe('sunset-blaze');

    await page.reload({ waitUntil: 'domcontentloaded' });
    // Check the CSS variable immediately after DOM content loads, before
    // the picker UI itself has necessarily hydrated — this is exactly
    // what the root layout's no-flash inline script exists to guarantee.
    const primaryImmediatelyAfterLoad = await page.evaluate(() =>
      document.documentElement.style.getPropertyValue('--s-primary')
    );
    expect(primaryImmediatelyAfterLoad.toLowerCase()).toBe('#c2410c');

    await page.waitForTimeout(500);
    await expect(sunsetBtn).toHaveAttribute('aria-pressed', 'true');
  });

  test('all 6 theme swatches are visible and clicking each one applies without error', async ({ page }) => {
    const themeNames = ['Galaxy Quest', 'Ocean Wave', 'Sunset Blaze', 'Jungle Trail', 'Candy Pop', 'Dino Roar'];
    for (const name of themeNames) {
      const btn = page.getByRole('button', { name: new RegExp(name, 'i') });
      await expect(btn).toBeVisible({ timeout: 5000 });
      await btn.click();
      await page.waitForTimeout(150);
      await expect(btn).toHaveAttribute('aria-pressed', 'true');
    }
  });

  test('preferences persist in localStorage after toggle', async ({ page }) => {
    const toggle = prefRow(page, 'Sound effects').locator('button');
    await expect(toggle).toBeVisible({ timeout: 5000 });
    await toggle.click();

    const prefs = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('mindmesh_prefs') ?? '{}')
    );
    // sounds key should be present and be a boolean
    expect(typeof prefs.sounds).toBe('boolean');
  });

  test('Sign out button logs out and redirects to /login', async ({ page }) => {
    const signOutBtn = page.getByRole('button', { name: /sign out/i });
    await expect(signOutBtn).toBeVisible({ timeout: 5000 });
    await signOutBtn.click();
    await page.waitForURL('**/login', { timeout: 5000 });
    await expect(page).toHaveURL(/\/login/);

    // The JWT itself is in an httpOnly cookie JS can't read (by design) —
    // the readable `logged_in` flag cookie is what the app checks, and
    // should be cleared too.
    const cookies = await page.context().cookies();
    expect(cookies.some((c) => c.name === 'logged_in')).toBe(false);

    // Regression: Sign out used to clear only client-side state, leaving the
    // httpOnly session cookie valid — the account stayed signed in.
    // page.request shares the browser's cookie jar.
    const me = await page.request.get(`${API_URL}/auth/me`);
    expect(me.status()).toBe(401);
  });

  test('after sign out, visiting /dashboard redirects to /login', async ({ page }) => {
    await page.getByRole('button', { name: /sign out/i }).click();
    await page.waitForURL('**/login');

    await page.goto('/dashboard');
    await page.waitForURL('**/login', { timeout: 5000 });
    await expect(page).toHaveURL(/\/login/);
  });

  test('Log out at the bottom of the side navigation signs out for real', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1024, 'The side navigation shows from 1024px wide.');
    await page.goto('/dashboard');
    const logOut = page.getByRole('complementary').getByRole('button', { name: 'Log out' });
    await expect(logOut).toBeVisible({ timeout: 5000 });
    await logOut.click();
    await page.waitForURL('**/login', { timeout: 5000 });

    // The refresh token is revoked and the cookies cleared, as with Sign out.
    const me = await page.request.get(`${API_URL}/auth/me`);
    expect(me.status()).toBe(401);
  });
});
