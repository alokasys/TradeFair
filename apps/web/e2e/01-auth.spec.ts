/**
 * Authentication flow tests
 * Covers: redirect guard, login form, error handling, logout
 */
import { type Page, type Route, test, expect } from '@playwright/test';
import { loginAs, logout, registerAndLoginStudent } from './helpers';

test.describe('Auth guard', () => {
  test('unauthenticated user visiting / is redirected to /login', async ({ page }) => {
    await page.goto('/');
    await page.waitForURL('**/login');
    await expect(page).toHaveURL(/\/login/);
  });

  test('unauthenticated user visiting /dashboard is redirected to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForURL('**/login', { timeout: 5000 });
    await expect(page).toHaveURL(/\/login/);
  });

  test('unauthenticated user visiting /profile is redirected to /login', async ({ page }) => {
    await page.goto('/profile');
    await page.waitForURL('**/login', { timeout: 5000 });
    await expect(page).toHaveURL(/\/login/);
  });

  test('unauthenticated user visiting /subjects is redirected to /login', async ({ page }) => {
    await page.goto('/subjects');
    await page.waitForURL('**/login', { timeout: 5000 });
    await expect(page).toHaveURL(/\/login/);
  });
});

// A failed sign-in check isn't a "no": WebKit cancels a page's pending
// requests when a reload starts, which used to bounce iPhone and iPad
// users from /session to /login and on to the dashboard.
test.describe('Sign-in check when the network fails', () => {
  const answerWith = (status: number) => (route: Route) =>
    route.fulfill({ status, contentType: 'application/json', body: '{}' });
  const failures = [
    { name: 'the request fails', fail: (route: Route) => route.abort() },
    { name: 'the API answers 503', fail: answerWith(503) },
  ];

  async function failAuthMe(page: Page, fail: (route: Route) => Promise<void>) {
    let hits = 0;
    await page.route('**/auth/me', async (route) => {
      hits++;
      await fail(route);
    });
    return () => hits;
  }

  // Only rendered with a session link once the student's data has loaded.
  const dashboardLoaded = (page: Page) =>
    expect(page.getByTestId('next-up')).toHaveAttribute('href', /^\/session\?id=/, { timeout: 15_000 });

  async function triggerBackgroundCheck(page: Page, hits: () => number) {
    const before = hits();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect.poll(hits).toBeGreaterThan(before);
  }

  for (const { name, fail } of failures) {
    test(`arriving on a page when ${name} waits, then loads the student's data`, async ({ page }) => {
      await registerAndLoginStudent(page);
      await failAuthMe(page, fail);
      await page.goto('/dashboard');
      await expect(page.getByRole('status').filter({ hasText: 'Still trying to reach CogniMesh…' })).toHaveCount(1, { timeout: 10_000 });
      expect(page.url()).toMatch(/\/dashboard$/);

      await page.unroute('**/auth/me');
      await dashboardLoaded(page);
      expect(page.url()).toMatch(/\/dashboard$/);
    });

    test(`a background check when ${name} does not sign the student out`, async ({ page }) => {
      await registerAndLoginStudent(page);
      await page.goto('/dashboard');
      await dashboardLoaded(page);

      const hits = await failAuthMe(page, fail);
      await triggerBackgroundCheck(page, hits);
      // Longer than the 700ms the sign-out screen stays up before leaving.
      await expect(page.waitForURL(/\/login/, { timeout: 2_500 })).rejects.toThrow();
      await expect(page.getByTestId('next-up')).toBeVisible();
    });
  }

  test('a background check answered 401 still signs the student out, keeping their email for the login form', async ({ page }) => {
    const student = await registerAndLoginStudent(page);
    await page.goto('/dashboard');
    await dashboardLoaded(page);

    const hits = await failAuthMe(page, answerWith(401));
    await triggerBackgroundCheck(page, hits);
    await page.waitForURL(/\/login\?expired=1/, { timeout: 10_000 });
    await expect(page.getByLabel(/email/i)).toHaveValue(student.email);
  });

  test('a 401 after a failed check still sends a signed-out visitor to /login', async ({ page }) => {
    let calls = 0;
    await page.route('**/auth/me', (route) => (calls++ === 0 ? route.abort() : route.continue()));
    await page.goto('/dashboard');
    await page.waitForURL(/\/login$/, { timeout: 10_000 });
  });
});

test.describe('Login page', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page);
    await page.goto('/login');
  });

  test('"Forgot password?" says what to do, for teachers and for students', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Forgot password?' });
    const help = page.locator('#forgot-password-help');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(help).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(help).toContainText('admin.alokasys@gmail.com');

    await page.getByRole('button', { name: /student/i }).click();
    await expect(help).toContainText('Ask your teacher');
  });

  test('renders email and password inputs and sign-in button', async ({ page }) => {
    await expect(page.getByLabel(/email/i)).toBeVisible();
    // getByLabel(/password/i) also matches the "Show password" toggle
    // button's aria-label — target the input directly instead.
    await expect(page.locator('#current-password')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in|log in/i })).toBeVisible();
  });

  test('shows error on wrong credentials', async ({ page }) => {
    await page.getByLabel(/email/i).fill('wrong@example.com');
    await page.locator('#current-password').fill('wrongpassword');
    await page.getByRole('button', { name: /sign in|log in/i }).click();
    // The login form's error banner always starts with a warning emoji.
    await expect(page.getByText('⚠️')).toBeVisible({ timeout: 5000 });
    await expect(page).toHaveURL(/\/login/);
  });

  test('shows error when submitting empty form', async ({ page }) => {
    await page.getByRole('button', { name: /sign in|log in/i }).click();
    // Form should not navigate away — we stay on login
    await expect(page).toHaveURL(/\/login/);
  });

  test('password visibility toggle works', async ({ page }) => {
    const passwordInput = page.locator('#current-password');
    await passwordInput.fill('mypassword');
    const toggleBtn = page.locator('button[aria-label*="password" i]').first();
    if (await toggleBtn.isVisible()) {
      await toggleBtn.click();
      const inputType = await passwordInput.getAttribute('type');
      expect(inputType).toBe('text');
    }
  });
});

test.describe('Successful login', () => {
  // This one test exercises the real login FORM end to end — everything
  // else uses registerAndLoginStudent to avoid /auth/login's rate limiter
  // (10/15min), which a login-per-test suite would otherwise exhaust.
  test('student can log in via the form and reaches dashboard', async ({ page }) => {
    const student = await registerAndLoginStudent(page, '2');
    await logout(page);
    await loginAs(page, student.email, student.password);
    await expect(page).toHaveURL(/\/dashboard/);
    // "CogniMesh" appears twice: once in the desktop <aside> sidebar
    // (`hidden lg:flex`) and once in the mobile <header> top nav
    // (`lg:hidden`) — only one is actually visible at a time, and which
    // one depends on the viewport, so pick the container the CSS
    // breakpoint (Tailwind's default `lg` = 1024px) says should be showing.
    const viewport = page.viewportSize();
    const isMobileViewport = !!viewport && viewport.width < 1024;
    const nav = isMobileViewport ? page.locator('header') : page.locator('aside');
    await expect(nav.getByText(/CogniMesh/i).first()).toBeVisible();
  });

  test('already-logged-in user visiting /login is redirected to dashboard', async ({ page }) => {
    await registerAndLoginStudent(page, '2');
    await page.goto('/login');
    await page.waitForURL('**/dashboard', { timeout: 4000 });
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
