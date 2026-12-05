/**
 * Family sign-up (v1.43.0): a parent or guardian creates their child's
 * student account at /register/student and gives COPPA consent; the child
 * then signs in with that email and password.
 */
import { test, expect, type Page } from '@playwright/test';
import { API_URL, logout } from './helpers';

let counter = 0;
const uniqueEmail = () => `e2e-family-${Date.now()}-${counter++}@example.com`;

async function fillForm(page: Page, opts: { childName: string; email: string; consent?: boolean }) {
  await page.goto('/register/student');
  await page.getByLabel('First name or nickname').fill(opts.childName);
  await page.getByLabel('Grade', { exact: true }).selectOption('4');
  await page.getByLabel('Your name').fill('Pat Parent');
  await page.getByLabel('Your email').fill(opts.email);
  await page.getByLabel('Password', { exact: true }).fill('FamilyPass123!');
  if (opts.consent !== false) await page.getByRole('checkbox').check();
}

test.describe('Student sign-up by a parent', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page);
  });

  test('creates the student account, signs in, and the login works on another device', async ({ page, browser }) => {
    const email = uniqueEmail();
    const childName = `Mia${Date.now() % 100000}`;
    await fillForm(page, { childName, email });
    await page.getByRole('button', { name: 'Create student account' }).click();
    await page.waitForURL('**/dashboard', { timeout: 15_000 });

    const me = (await (await page.request.get(`${API_URL}/auth/me`)).json()).data;
    expect(me).toMatchObject({ role: 'student', gradeLevel: '4', displayName: childName });

    const other = await browser.newContext();
    const login = await other.request.post(`${API_URL}/auth/login`, { data: { email, password: 'FamilyPass123!' } });
    expect(login.status()).toBe(200);
    const otherPage = await other.newPage();
    await otherPage.goto('/profile');
    await expect(otherPage.getByRole('heading', { name: childName })).toBeVisible({ timeout: 10_000 });
    await other.close();
  });

  test('needs the parent or guardian box ticked', async ({ page }) => {
    await fillForm(page, { childName: 'NoConsent', email: uniqueEmail(), consent: false });
    await page.getByRole('button', { name: 'Create student account' }).click();
    await expect(page.getByRole('main').getByRole('alert')).toContainText('parent or guardian');
    await expect(page).toHaveURL(/\/register\/student$/);
  });

  test('offers to sign in when the email already has an account', async ({ page }) => {
    const email = uniqueEmail();
    const res = await page.request.post(`${API_URL}/auth/register/child`, {
      data: { parentName: 'Pat Parent', email, password: 'FamilyPass123!', childName: 'First', gradeLevel: '2', consent: true },
    });
    expect(res.status()).toBe(201);
    await logout(page);

    await fillForm(page, { childName: 'Second', email });
    await page.getByRole('button', { name: 'Create student account' }).click();
    const alert = page.getByRole('main').getByRole('alert');
    await expect(alert).toContainText('already has an account');
    await expect(alert.getByRole('link', { name: 'Sign in instead' })).toHaveAttribute('href', '/login');
  });

  test('the API refuses a sign-up without consent', async ({ page }) => {
    const res = await page.request.post(`${API_URL}/auth/register/child`, {
      data: { parentName: 'Pat Parent', email: uniqueEmail(), password: 'FamilyPass123!', childName: 'Kid', gradeLevel: '2' },
    });
    expect(res.status()).toBe(400);
  });

  test('the login page links to it', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Sign up a student' }).click();
    await expect(page).toHaveURL(/\/register\/student$/);
    await expect(page.getByRole('heading', { name: 'Sign up a student' })).toBeVisible();
  });

  // Every student account comes from a parent or a teacher; the demo lesson,
  // which made one with no sign-up, is off unless ENABLE_DEMO turns it on.
  test('offers no demo lesson, and the API has no demo route', async ({ page }) => {
    await page.goto('/login');
    const student = page.getByRole('button', { name: /student/i }).first();
    if (await student.isVisible()) await student.click();
    await expect(page.getByRole('link', { name: 'Sign up a student' })).toBeVisible();
    await expect(page.getByRole('button', { name: /demo/i })).toHaveCount(0);
    expect((await page.request.post(`${API_URL}/auth/demo`)).status()).toBe(404);
  });
});
