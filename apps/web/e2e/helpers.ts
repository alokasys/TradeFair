import { type APIRequestContext, type Page, expect } from '@playwright/test';
import { execSync } from 'node:child_process';

export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
export const API_URL = process.env.API_URL ?? 'http://localhost:3001/api/v1';
const PG_CONTAINER = process.env.PG_CONTAINER ?? 'cognimesh-postgres';
const PG_USER = process.env.PG_USER ?? 'cognimesh';
const PG_DB = process.env.PG_DB ?? 'cognimesh';

let counter = 0;

export interface TestStudent {
  email: string;
  password: string;
  displayName: string;
}

/**
 * Provisions a brand-new student account AND leaves the caller
 * authenticated as that student. Student accounts can no longer be
 * self-registered (COPPA — see auth.router.ts POST /register/student,
 * blocked); the only path now is teacher/school provisioning, so this
 * registers a throwaway teacher, creates a classroom at the requested
 * grade, provisions a student into it, then logs in as that student —
 * mirroring the real flow a teacher and student would go through.
 *
 * Uses `page.request` (not the standalone `request` fixture) specifically
 * because page.request shares its cookie jar with the page's browser
 * context — the bare `request` fixture is an isolated APIRequestContext
 * whose cookies never reach `page`, which silently left every "logged in"
 * test actually logged out.
 *
 * The final /auth/login call would otherwise exhaust that endpoint's
 * 10/15min rate limit partway through a suite this size — loginLimiter
 * skips itself in local dev for exactly this reason (see auth.router.ts);
 * it's still enforced in test/production.
 */
export async function registerAndLoginStudent(page: Page, gradeLevel = '2'): Promise<TestStudent> {
  const suffix = `${Date.now()}-${counter++}`;
  const displayName = `E2EKid${suffix.slice(-6)}`;

  const teacherRes = await page.request.post(`${API_URL}/auth/register/teacher`, {
    data: {
      email: `e2e-teacher-for-student-${suffix}@cognimesh.local`,
      password: 'E2ETestPass123!',
      displayName: `E2ESetupTeacher${suffix.slice(-6)}`,
    },
  });
  if (!teacherRes.ok()) {
    throw new Error(`Failed to register setup teacher: ${teacherRes.status()} ${await teacherRes.text()}`);
  }

  const classroomRes = await page.request.post(`${API_URL}/classrooms`, {
    data: { name: `E2E Classroom ${suffix}`, gradeLevel },
  });
  if (!classroomRes.ok()) {
    throw new Error(`Failed to create setup classroom: ${classroomRes.status()} ${await classroomRes.text()}`);
  }
  const classroom = (await classroomRes.json()).data as { id: string };

  const provisionRes = await page.request.post(`${API_URL}/classrooms/${classroom.id}/students`, {
    data: { displayName },
  });
  if (!provisionRes.ok()) {
    throw new Error(`Failed to provision test student: ${provisionRes.status()} ${await provisionRes.text()}`);
  }
  const provisioned = (await provisionRes.json()).data as { loginEmail: string; temporaryPassword: string };

  // Drop the setup teacher's session before logging in as the student —
  // otherwise the student's auth cookies would just layer on top of it.
  await page.context().clearCookies();
  const student: TestStudent = { email: provisioned.loginEmail, password: provisioned.temporaryPassword, displayName };
  const loginRes = await page.request.post(`${API_URL}/auth/login`, { data: student });
  if (!loginRes.ok()) {
    throw new Error(`Failed to log in as provisioned test student: ${loginRes.status()} ${await loginRes.text()}`);
  }

  // 'networkidle', not the default 'load': AuthGuard's redirect check runs
  // in a useEffect after hydration, not at the 'load' event. Returning too
  // early let a caller immediately clear cookies (e.g. a logout() +
  // loginAs() combo) before that effect had run — AuthGuard would then
  // fire its own router.replace('/login') at the same moment as an
  // explicit navigation elsewhere, and Playwright would report "Navigation
  // ... interrupted by another navigation" to the same URL.
  await page.goto('/dashboard', { waitUntil: 'networkidle' });
  return student;
}

/**
 * Registers a student and flips them to premium directly in Postgres — the
 * app has no self-serve upgrade flow (no billing/admin endpoint), and this
 * whole suite already assumes a live local dev stack (the same one the API
 * itself needs to run at all), so reaching into that stack's DB for a
 * setup step is no new assumption. Needed for anything gated behind
 * `isPremium` — e.g. the subjects page's grade-level picker, which renders
 * as plain static text (no buttons at all) for a free-tier student.
 */
export async function registerAndLoginPremiumStudent(page: Page, gradeLevel = '2'): Promise<TestStudent> {
  const suffix = `${Date.now()}-${counter++}`;
  const displayName = `E2EPro${suffix.slice(-6)}`;

  const teacherRes = await page.request.post(`${API_URL}/auth/register/teacher`, {
    data: {
      email: `e2e-teacher-for-premium-${suffix}@cognimesh.local`,
      password: 'E2ETestPass123!',
      displayName: `E2ESetupTeacher${suffix.slice(-6)}`,
    },
  });
  if (!teacherRes.ok()) {
    throw new Error(`Failed to register setup teacher: ${teacherRes.status()} ${await teacherRes.text()}`);
  }

  const classroomRes = await page.request.post(`${API_URL}/classrooms`, {
    data: { name: `E2E Premium Classroom ${suffix}`, gradeLevel },
  });
  if (!classroomRes.ok()) {
    throw new Error(`Failed to create setup classroom: ${classroomRes.status()} ${await classroomRes.text()}`);
  }
  const classroom = (await classroomRes.json()).data as { id: string };

  const provisionRes = await page.request.post(`${API_URL}/classrooms/${classroom.id}/students`, {
    data: { displayName },
  });
  if (!provisionRes.ok()) {
    throw new Error(`Failed to provision test student: ${provisionRes.status()} ${await provisionRes.text()}`);
  }
  const provisioned = (await provisionRes.json()).data as { loginEmail: string; temporaryPassword: string };
  const student: TestStudent = { email: provisioned.loginEmail, password: provisioned.temporaryPassword, displayName };

  // Drop the setup teacher's session before logging in as the student —
  // otherwise the student's auth cookies would just layer on top of it.
  await page.context().clearCookies();
  const loginRes = await page.request.post(`${API_URL}/auth/login`, { data: student });
  if (!loginRes.ok()) {
    throw new Error(`Failed to log in as provisioned test student: ${loginRes.status()} ${await loginRes.text()}`);
  }

  execSync(
    `docker exec -i ${PG_CONTAINER} psql -U ${PG_USER} -d ${PG_DB} -c ` +
      `"UPDATE students SET is_premium = true WHERE id = (SELECT s.id FROM students s JOIN users u ON u.id = s.user_id WHERE u.email = '${student.email}');"`
  );
  // The access token from login above still encodes isPremium: false —
  // refresh to get one reflecting the flag we just flipped. Not rate
  // limited, unlike /auth/login.
  const refreshRes = await page.request.post(`${API_URL}/auth/refresh`);
  if (!refreshRes.ok()) {
    throw new Error(`Failed to refresh premium test student token: ${refreshRes.status()}`);
  }

  await page.goto('/dashboard', { waitUntil: 'networkidle' });
  return student;
}

export async function registerAndLoginTeacher(page: Page): Promise<TestStudent> {
  const suffix = `${Date.now()}-${counter++}`;
  const teacher: TestStudent = {
    email: `e2e-teacher-${suffix}@cognimesh.local`,
    password: 'E2ETestPass123!',
    displayName: `E2ETeacher${suffix.slice(-6)}`,
  };

  const res = await page.request.post(`${API_URL}/auth/register/teacher`, { data: teacher });
  if (!res.ok()) {
    throw new Error(`Failed to register test teacher: ${res.status()} ${await res.text()}`);
  }
  // 'networkidle', not the default 'load': AuthGuard's redirect check runs
  // in a useEffect after hydration, not at the 'load' event. Returning too
  // early let a caller immediately clear cookies (e.g. a logout() +
  // loginAs() combo) before that effect had run — AuthGuard would then
  // fire its own router.replace('/login') at the same moment as an
  // explicit navigation elsewhere, and Playwright would report "Navigation
  // ... interrupted by another navigation" to the same URL.
  await page.goto('/dashboard', { waitUntil: 'networkidle' });
  return teacher;
}

/**
 * Logs in via the login page UI — for the small number of tests that
 * specifically need to exercise the login form itself. Everything else
 * should use registerAndLoginStudent/Teacher to avoid the rate limiter.
 */
export async function loginAs(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.locator('#email').fill(email);
  await page.locator('#current-password').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL('**/dashboard', { timeout: 15_000 });
}

/**
 * Clears the httpOnly auth cookies (the JWT never lives in localStorage —
 * see apps/web/src/lib/auth.ts) so the next test starts unauthenticated.
 */
export async function logout(page: Page) {
  await page.context().clearCookies();
}

/**
 * A teacher's class with picture sign-in turned on and one student with
 * pictures, set up through the API. Pass a request context that is not the
 * kid's page, so the browser under test stays signed out.
 */
export async function setUpPictureClass(request: APIRequestContext, studentName = 'Mia') {
  const email = `kid-e2e-${Date.now()}-${counter++}@cognimesh.local`;
  expect((await request.post(`${API_URL}/auth/register/teacher`, {
    data: { email, password: 'KidE2ePass123!', displayName: 'Kid Teacher' },
  })).ok()).toBe(true);
  const classroomId = (await (await request.post(`${API_URL}/classrooms`, { data: { name: 'Sunflowers', gradeLevel: 'K' } })).json()).data.id;
  const studentId = (await (await request.post(`${API_URL}/classrooms/${classroomId}/students`, { data: { displayName: studentName } })).json()).data.studentId;
  const loginCode = (await (await request.put(`${API_URL}/classrooms/${classroomId}/login-code`)).json()).data.loginCode as string;
  const pictures = (await (await request.post(`${API_URL}/classrooms/${classroomId}/students/${studentId}/picture-password`)).json())
    .data.pictures as Array<{ id: string; label: string }>;
  return { classroomId, studentId, loginCode, pictures };
}

/**
 * Gives the question on screen a complete answer, whatever its type: the
 * first choice, the palette in its shown order, or each left item paired
 * with the right item in the same row. Right or wrong doesn't matter.
 */
export async function fillAnyAnswer(page: Page) {
  const choices = page.getByRole('group', { name: 'Answer choices' }).getByRole('button');
  const multi = page.getByRole('group', { name: 'Select all that apply' }).getByRole('button');
  const palette = page.getByTestId('ordering-palette').getByRole('button');
  const left = page.getByTestId('matching-left').getByRole('button');
  const right = page.getByTestId('matching-right').getByRole('button');
  await expect(choices.or(multi).or(palette).or(left).first()).toBeVisible({ timeout: 15_000 });
  if (await choices.count()) return choices.first().click();
  if (await multi.count()) return multi.first().click();
  if (await palette.count()) {
    while (await palette.count()) await palette.first().click();
    return;
  }
  const pairs = await left.count();
  for (let i = 0; i < pairs; i++) {
    await left.nth(i).click();
    await right.nth(i).click();
  }
}
