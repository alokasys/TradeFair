/**
 * Teacher classroom provisioning — one of the two paths to a new student
 * account (the other is a parent's sign-up, 15-student-signup.spec.ts);
 * direct student self-registration stays blocked (COPPA: no consent step).
 * Covers the full loop: teacher creates a classroom, provisions a student,
 * and that student's credentials actually work.
 */
import { type APIRequestContext, type Page, test, expect } from '@playwright/test';
import { API_URL, registerAndLoginTeacher } from './helpers';

test.describe('Direct student self-registration is blocked', () => {
  test('POST /auth/register/student always returns 403', async ({ page }) => {
    const res = await page.request.post('http://localhost:3001/api/v1/auth/register/student', {
      data: { email: 'nope@cognimesh.local', password: 'Passw0rd!2345', displayName: 'Nope', gradeLevel: '3' },
    });
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.code).toBe('SCHOOL_ENROLLMENT_REQUIRED');
  });

  test('/register/student is the parent sign-up, with its consent box', async ({ page }) => {
    await page.goto('/register/student');
    await expect(page.getByText(/for parents and guardians/i)).toBeVisible();
    await expect(page.getByRole('checkbox', { name: /parent or legal guardian/i })).toBeVisible();
  });
});

test.describe('Teacher classroom page', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginTeacher(page);
    await page.goto('/classroom');
  });

  test('starts empty with a create-classroom form', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'My Classrooms' })).toBeVisible();
    await expect(page.getByText(/create your first classroom/i)).toBeVisible();
  });

  test('creating a classroom shows it in the list and reveals the add-student form', async ({ page }) => {
    await page.locator('#classroom-name').fill('e2e Test Classroom');
    await page.getByRole('button', { name: '5', exact: true }).click();
    await page.getByRole('button', { name: 'Create classroom' }).click();

    await expect(page.getByRole('heading', { name: /add a student to e2e Test Classroom/i })).toBeVisible();
    await expect(page.getByText(/grade 5/i)).toBeVisible();
  });

  test('provisioning a student shows credentials once and adds them to the roster', async ({ page }) => {
    await page.locator('#classroom-name').fill('Roster Test Classroom');
    await page.getByRole('button', { name: 'Create classroom' }).click();
    await expect(page.getByText(/add a student to roster test classroom/i)).toBeVisible();

    await page.locator('#student-name').fill('Jordan');
    await page.getByRole('button', { name: '+ Add student' }).click();

    await expect(page.getByText("Jordan's login")).toBeVisible();
    await expect(page.getByText(/@cognimesh\.local/)).toBeVisible();
    await expect(page.getByText('Roster (1)')).toBeVisible();
    await expect(page.getByText('Jordan', { exact: true })).toBeVisible();

    // Dismissing the credential card doesn't remove the roster entry
    await page.getByLabel('Dismiss').click();
    await expect(page.getByText("Jordan's login")).not.toBeVisible();
    await expect(page.getByText('Roster (1)')).toBeVisible();
  });

  test('a provisioned student can actually log in with the issued credentials', async ({ page }) => {
    await page.locator('#classroom-name').fill('Login Test Classroom');
    await page.getByRole('button', { name: 'Create classroom' }).click();
    await page.locator('#student-name').fill('Sam');
    await page.getByRole('button', { name: '+ Add student' }).click();

    const loginEmail = await page.getByTestId('student-login-email').textContent();
    const password = await page.getByTestId('student-temp-password').textContent();

    // Fresh, unauthenticated context — the teacher's own session must not
    // leak into this login.
    await page.context().clearCookies();
    const loginRes = await page.request.post('http://localhost:3001/api/v1/auth/login', {
      data: { email: loginEmail!.trim(), password: password!.trim() },
    });
    expect(loginRes.ok()).toBe(true);

    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/dashboard/);
    const me = await page.request.get('http://localhost:3001/api/v1/auth/me');
    const meBody = await me.json();
    expect(meBody.data.role).toBe('student');
  });
});

test.describe('Teacher resets a student password', () => {
  async function classWithStudent(page: Page, displayName: string) {
    await registerAndLoginTeacher(page);
    const classroom = await newClass(page);
    const provisioned = await page.request.post(`${API_URL}/classrooms/${classroom.id}/students`, { data: { displayName } });
    const student = (await provisioned.json()).data as { studentId: string; loginEmail: string; temporaryPassword: string };
    return { classroom, student };
  }

  async function newClass(page: Page) {
    const created = await page.request.post(`${API_URL}/classrooms`, { data: { name: 'Reset Class', gradeLevel: '3' } });
    return (await created.json()).data as { id: string; joinCode: string };
  }

  const loginStatus = async (request: APIRequestContext, email: string, password: string) =>
    (await request.post(`${API_URL}/auth/login`, { data: { email, password } })).status();

  test('gives the student a new password, shown once, and the old one stops working', async ({ page, playwright }) => {
    const { student } = await classWithStudent(page, 'Ava');
    await page.goto('/classroom');
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Reset password for Ava' }).click();

    await expect(page.getByTestId('student-login-email')).toHaveText(student.loginEmail);
    const newPassword = (await page.getByTestId('student-temp-password').textContent())!.trim();
    expect(newPassword).not.toBe(student.temporaryPassword);
    await expect(page.getByRole('status').filter({ hasText: 'New password ready for Ava' })).toHaveCount(1);

    const anonymous = await playwright.request.newContext();
    expect(await loginStatus(anonymous, student.loginEmail, student.temporaryPassword)).toBe(401);
    expect(await loginStatus(anonymous, student.loginEmail, newPassword)).toBe(200);
    await anonymous.dispose();
  });

  test('cancelling the confirmation keeps the old password', async ({ page, playwright }) => {
    const { student } = await classWithStudent(page, 'Ava');
    await page.goto('/classroom');
    const resets: string[] = [];
    page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/password')) resets.push(r.url()); });
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.getByRole('button', { name: 'Reset password for Ava' }).click();

    await page.waitForTimeout(1000);
    expect(resets).toEqual([]);
    await expect(page.getByTestId('student-temp-password')).toHaveCount(0);
    const anonymous = await playwright.request.newContext();
    expect(await loginStatus(anonymous, student.loginEmail, student.temporaryPassword)).toBe(200);
    await anonymous.dispose();
  });

  test("a student who joins another teacher's class with the code can't be taken over by that teacher", async ({ page, playwright }) => {
    const { student } = await classWithStudent(page, 'Ben');
    await page.context().clearCookies();
    await registerAndLoginTeacher(page);
    const otherClass = await newClass(page);

    const kid = await playwright.request.newContext();
    expect(await loginStatus(kid, student.loginEmail, student.temporaryPassword)).toBe(200);
    expect((await kid.post(`${API_URL}/classrooms/join`, { data: { joinCode: otherClass.joinCode } })).ok()).toBe(true);
    await kid.dispose();

    await page.goto('/classroom');
    await expect(page.getByText('Roster (1)')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset password for Ben' })).toHaveCount(0);
    await expect(page.getByText('Only the teacher who made this login can reset it').first()).toBeVisible();
    const base = `${API_URL}/classrooms/${otherClass.id}/students/${student.studentId}`;
    expect((await page.request.post(`${base}/password`)).status()).toBe(403);
    expect((await page.request.post(`${base}/picture-password`)).status()).toBe(403);
  });

  test("another teacher can't reset a student who isn't in their class", async ({ page }) => {
    const { student } = await classWithStudent(page, 'Cal');
    await page.context().clearCookies();
    await registerAndLoginTeacher(page);
    const otherClass = await newClass(page);
    const res = await page.request.post(`${API_URL}/classrooms/${otherClass.id}/students/${student.studentId}/password`);
    expect(res.status()).toBe(404);
  });
});
