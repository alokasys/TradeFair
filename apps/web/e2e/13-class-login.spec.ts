/**
 * Kid-friendly sign-in (v1.37.2): a teacher turns on picture sign-in and
 * prints cards; a young student types the class code once, taps their name,
 * then taps their two pictures. No email or password.
 */
import { test, expect, type Page } from '@playwright/test';
import { API_URL, registerAndLoginTeacher, setUpPictureClass } from './helpers';

async function enterCode(page: Page, code: string) {
  await page.goto('/class-login');
  await page.getByLabel('Class code').fill(code.toLowerCase());
  await page.getByRole('button', { name: /^Next/ }).click();
}

// Next.js renders its own (empty) role="alert" route announcer on every page.
const errorAlert = (page: Page) => page.getByRole('alert').filter({ hasText: /\S/ });

const pictureButton = (page: Page, label: string) =>
  page.getByRole('group', { name: 'Your pictures' }).getByRole('button', { name: new RegExp(`^\\W*${label}$`) });

test.describe('Kid sign-in with class code and pictures', () => {
  test('a student signs in by tapping their name and two pictures, and lands on Home', async ({ page, request }) => {
    const { loginCode, pictures } = await setUpPictureClass(request, 'Mia');
    await enterCode(page, loginCode);
    await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeFocused();
    await expect(page.getByText('Sunflowers')).toBeVisible();

    await page.getByRole('button', { name: /Mia/ }).click();
    await expect(page.getByRole('heading', { name: 'Hi Mia!' })).toBeFocused();
    await expect(page.getByRole('group', { name: 'Your pictures' }).getByRole('button')).toHaveCount(16);

    await pictureButton(page, pictures[0]!.label).click();
    await pictureButton(page, pictures[1]!.label).click();
    await page.waitForURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: 'Mia!' })).toBeVisible();
  });

  test('the right pictures in the wrong order are rejected kindly and the picks reset', async ({ page, request }) => {
    const { loginCode, pictures } = await setUpPictureClass(request, 'Leo');
    await enterCode(page, loginCode);
    await page.getByRole('button', { name: /Leo/ }).click();
    await pictureButton(page, pictures[1]!.label).click();
    await pictureButton(page, pictures[0]!.label).click();
    await expect(errorAlert(page)).toHaveText("Those aren't your pictures. Try again!");
    await expect(page).toHaveURL(/\/class-login/);
    await expect(pictureButton(page, pictures[1]!.label)).toHaveAttribute('aria-pressed', 'false');
  });

  test('five wrong tries lock picture sign-in and say to ask the teacher', async ({ page, request }) => {
    const { loginCode, pictures } = await setUpPictureClass(request, 'Zoe');
    await enterCode(page, loginCode);
    await page.getByRole('button', { name: /Zoe/ }).click();
    for (let i = 1; i <= 5; i++) {
      await pictureButton(page, pictures[1]!.label).click();
      await pictureButton(page, pictures[0]!.label).click();
      if (i < 5) await expect(errorAlert(page)).toHaveText("Those aren't your pictures. Try again!");
      // Wait for the picks to reset, so the next taps start a new attempt.
      if (i < 5) await expect(pictureButton(page, pictures[1]!.label)).toHaveAttribute('aria-pressed', 'false');
    }
    await expect(errorAlert(page)).toContainText('Too many tries. Ask your teacher');
    await expect(pictureButton(page, pictures[0]!.label)).toBeDisabled();
  });

  test('the device remembers its class, so the next student starts at "Who are you?"', async ({ page, request }) => {
    const { loginCode } = await setUpPictureClass(request, 'Ivy');
    await enterCode(page, loginCode);
    await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeVisible();
    await page.goto('/class-login');
    await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeVisible();
    await page.getByRole('button', { name: /change class code/i }).click();
    await expect(page.getByRole('heading', { name: 'Type your class code' })).toBeVisible();
  });

  test('an unknown code explains what to do instead of failing silently', async ({ page }) => {
    await enterCode(page, 'ZZZZZZ');
    await expect(errorAlert(page)).toContainText("We couldn't find that class code");
    await expect(page.getByRole('heading', { name: 'Type your class code' })).toBeVisible();
  });

  test('a too-short code gets the same friendly message, not a validation error', async ({ page }) => {
    await enterCode(page, 'AB');
    await expect(errorAlert(page)).toContainText("We couldn't find that class code");
  });

  test('if the teacher changes the code while a device is open, the kid is sent back to type the new one', async ({ page, request }) => {
    const { classroomId, loginCode, pictures } = await setUpPictureClass(request, 'Max');
    await enterCode(page, loginCode);
    await page.getByRole('button', { name: /Max/ }).click();
    expect((await request.put(`${API_URL}/classrooms/${classroomId}/login-code`)).ok()).toBe(true);

    await pictureButton(page, pictures[0]!.label).click();
    await pictureButton(page, pictures[1]!.label).click();
    await expect(errorAlert(page)).toHaveText('Your class code has changed. Ask your teacher for the new one.');
    await expect(page.getByRole('heading', { name: 'Type your class code' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('mindmesh_class_code'))).toBeNull();
  });

  test('a server error keeps the saved class code, so the teacher does not retype it on every device', async ({ page, request }) => {
    const { loginCode } = await setUpPictureClass(request, 'Eli');
    await enterCode(page, loginCode);
    await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeVisible();

    await page.route('**/auth/class-login/roster', (route) =>
      route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ code: 'SERVICE_UNAVAILABLE', message: 'down' }) })
    );
    await page.reload();
    await expect(errorAlert(page)).toContainText("We couldn't open your class just now");
    expect(await page.evaluate(() => localStorage.getItem('mindmesh_class_code'))).toBe(loginCode);

    await page.unroute('**/auth/class-login/roster');
    await page.getByRole('button', { name: /^Next/ }).click();
    await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeVisible();
  });

  test('the regular login page links young students here', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /student/i }).first().click();
    await page.getByRole('link', { name: /class code and pictures/i }).click();
    await expect(page).toHaveURL(/\/class-login/);
  });
});

test.describe('Teacher: picture sign-in setup', () => {
  test('turn on, make pictures for students without them, and get printable cards', async ({ page }) => {
    await registerAndLoginTeacher(page);
    const classroomId = (await (await page.request.post(`${API_URL}/classrooms`, { data: { name: 'Room 4', gradeLevel: '1' } })).json()).data.id;
    await page.request.post(`${API_URL}/classrooms/${classroomId}/students`, { data: { displayName: 'Noah' } });
    await page.request.post(`${API_URL}/classrooms/${classroomId}/students`, { data: { displayName: 'Ava' } });
    await page.request.post(`${API_URL}/classrooms`, { data: { name: 'Room 5', gradeLevel: '1' } });
    await page.goto('/classroom', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Room 4/ }).click();

    const panel = page.getByTestId('picture-login-panel');
    await panel.getByRole('button', { name: 'Turn on picture sign-in' }).click();
    await expect(panel.getByTestId('class-login-code')).toHaveText(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);

    await panel.getByRole('button', { name: 'Make pictures for 2 students without them' }).click();
    await expect(panel.getByTestId('login-card')).toHaveCount(2);
    await expect(panel.getByTestId('login-card').first()).toContainText('1st');
    await expect(panel.getByRole('button', { name: 'Print cards' })).toBeVisible();
    await expect(panel.getByText('Pictures set')).toHaveCount(2);

    // Unprinted cards survive looking at another class (their pictures are never shown again).
    await page.getByRole('button', { name: /Room 5/ }).click();
    await expect(panel.getByTestId('login-card')).toHaveCount(0);
    await page.getByRole('button', { name: /Room 4/ }).click();
    await expect(panel.getByTestId('login-card')).toHaveCount(2);

    // Printing shows only the cards (the app shell's scroll container used to clip them to a blank page).
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#print-cards').getByTestId('login-card')).toHaveCount(2);
    await expect(page.locator('#print-cards')).toBeVisible();
    await expect(panel).toBeHidden();
  });
});
