/**
 * Teacher Home (/dashboard as a teacher). Until v1.36.0 teachers saw the
 * student dashboard: zeros, "Sign in as a student to track your learning",
 * and student-only nav (Awards, Progress).
 */
import { test, expect, type Page } from '@playwright/test';
import { API_URL, registerAndLoginTeacher } from './helpers';

async function createClassroom(page: Page, name: string, gradeLevel = '3'): Promise<string> {
  const res = await page.request.post(`${API_URL}/classrooms`, { data: { name, gradeLevel } });
  expect(res.ok()).toBe(true);
  return (await res.json()).data.id;
}

async function provisionStudent(page: Page, classroomId: string, displayName: string) {
  const res = await page.request.post(`${API_URL}/classrooms/${classroomId}/students`, { data: { displayName } });
  expect(res.ok()).toBe(true);
}

test.describe('Teacher Home', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginTeacher(page);
  });

  test('a new teacher sees a create-classroom call to action, not the student dashboard', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Create your first classroom' })).toBeVisible();
    await expect(page.getByRole('link', { name: /create a classroom/i })).toHaveAttribute('href', '/classroom');
    await expect(page.getByText(/sign in as a student/i)).toHaveCount(0);
    await expect(page.getByText(/continue learning/i)).toHaveCount(0);
  });

  test('teacher nav has Classroom and no student-only Awards or Progress', async ({ page }) => {
    await expect(page.getByRole('link', { name: /classroom/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /awards/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /progress/i })).toHaveCount(0);
  });

  test('shows class summary, flags a student who has not started, and lists them', async ({ page }) => {
    const classroomId = await createClassroom(page, 'Room 12');
    await provisionStudent(page, classroomId, 'Avery');
    await page.reload({ waitUntil: 'networkidle' });

    await expect(page.getByText('Room 12 · Grade 3')).toBeVisible();
    await expect(page.getByText('0 of 1')).toBeVisible();

    const attention = page.getByRole('region', { name: /needs attention/i });
    await expect(attention.getByText('Avery')).toBeVisible();
    await expect(attention.getByText('Not started')).toBeVisible();

    const row = page.getByRole('row', { name: /Avery/ });
    await expect(row.getByRole('cell').first()).toHaveText('—');
    await expect(row.getByRole('cell').last()).toHaveText('Never');
  });

  test('an empty classroom prompts the teacher to add students', async ({ page }) => {
    await createClassroom(page, 'Empty Room');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'No students in this class yet' })).toBeVisible();
    await expect(page.getByRole('link', { name: /add students/i })).toBeVisible();
  });

  test('with several classrooms, the class selector switches what is shown', async ({ page }) => {
    const first = await createClassroom(page, 'Alpha Class', '2');
    const second = await createClassroom(page, 'Beta Class', '4');
    await provisionStudent(page, first, 'Riley');
    await provisionStudent(page, second, 'Morgan');
    await page.reload({ waitUntil: 'networkidle' });

    const select = page.getByLabel('Class');
    await expect(select).toBeVisible();
    await select.selectOption({ label: 'Beta Class (Grade 4)' });
    await expect(page.getByText('Beta Class · Grade 4')).toBeVisible();
    await expect(page.getByRole('row', { name: /Morgan/ })).toBeVisible();
    await expect(page.getByRole('row', { name: /Riley/ })).toHaveCount(0);
  });

  test('students cannot read class progress through the API', async ({ page }) => {
    const classroomId = await createClassroom(page, 'Private Room');
    const res = await page.request.post(`${API_URL}/classrooms/${classroomId}/students`, { data: { displayName: 'Sam' } });
    const { loginEmail, temporaryPassword } = (await res.json()).data;

    const login = await page.request.post(`${API_URL}/auth/login`, { data: { email: loginEmail, password: temporaryPassword } });
    expect(login.ok()).toBe(true);
    const { accessToken } = (await login.json()).data;
    const progress = await page.request.get(`${API_URL}/classrooms/${classroomId}/progress`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(progress.status()).toBe(403);
  });
});
