/**
 * axe-core accessibility scan: WCAG 2.0/2.1/2.2 A + AA and Section 508.
 * Fails on any violation (color contrast, names, targets, link styling...),
 * across public, student and teacher pages and every student color theme.
 * Set A11Y_OUT=<file> to also write the raw violations as JSON.
 */
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { layoutProblems } from './a11y-layout';
import { API_URL, fillAnyAnswer, registerAndLoginPremiumStudent, registerAndLoginStudent, setUpPictureClass } from './helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'section508'];
const THEMES = ['Galaxy Quest', 'Ocean Wave', 'Sunset Blaze', 'Jungle Trail', 'Candy Pop', 'Dino Roar'];

async function scan(page: Page, name: string) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(1200); // let entrance animations finish so contrast is measured at rest
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => `${n.target.join(' ')} :: ${n.failureSummary?.split('\n').pop()?.trim()}`),
  }));
  if (process.env.A11Y_OUT && report.length) {
    writeFileSync(`${process.env.A11Y_OUT}.${name.replace(/\W+/g, '_')}.json`, JSON.stringify(report, null, 2));
  }
  expect(report, `axe violations on ${name}`).toEqual([]);
}

test.describe('Accessibility (axe-core)', () => {
  test('public pages', async ({ page }) => {
    for (const path of ['/login', '/register', '/register/student', '/privacy', '/terms', '/does-not-exist']) {
      await page.goto(path);
      await scan(page, path);
    }
    await page.goto('/login');
    await page.getByRole('button', { name: /student/i }).first().click();
    await scan(page, '/login student tab');
  });

  test('student pages', async ({ page }) => {
    // Twenty-three session pages are scanned here, each waiting for the network to settle.
    test.setTimeout(450_000);
    await registerAndLoginStudent(page);
    for (const path of ['/dashboard', '/subjects', '/progress', '/awards', '/profile', '/backpack', '/help']) {
      await page.goto(path);
      await scan(page, path);
    }
    await page.goto('/session?id=ela-6-summarizing');
    await page.locator('.answer-tile').first().waitFor({ timeout: 15_000 });
    await scan(page, '/session question');
    await page.getByRole('button', { name: 'Hint', exact: true }).click();
    await scan(page, '/session hint open');
    // Every question in this skill draws a number line.
    await page.goto('/session?id=math-3-fractions-number-line');
    await page.locator('.s-card svg[role="img"]').waitFor({ timeout: 15_000 });
    await scan(page, '/session number line');
    // A ruler or a line plot, whichever comes first.
    await page.goto('/session?id=math-3-measure-line-plots');
    await page.locator('.s-card svg[role="img"]').waitFor({ timeout: 15_000 });
    await scan(page, '/session ruler or line plot');
    await page.goto('/session?id=math-3-scaled-graphs');
    await page.locator('.s-card svg[role="img"]').waitFor({ timeout: 15_000 });
    await scan(page, '/session graph');
    for (const skill of ['math-3-quadrilaterals', 'math-3-partition-shapes', 'math-4-line-plots-fractions', 'math-4-angles-add', 'math-K-compose-shapes', 'math-5-volume-cubes', 'math-5-coordinate-grid', 'math-6-coordinate-plane', 'math-6-polygons-coordinates', 'math-6-data-displays', 'math-8-congruence-similarity', 'math-8-parallel-lines', 'math-8-describe-graphs']) {
      await page.goto(`/session?id=${skill}`);
      await page.locator('.s-card svg[role="img"]').waitFor({ timeout: 15_000 });
      await scan(page, `/session ${skill}`);
    }
    // A net, or a box described in words, whichever comes first.
    await page.goto('/session?id=math-6-nets-surface-area');
    await page.locator('.s-card h2').waitFor({ timeout: 15_000 });
    await scan(page, '/session nets');
    // Kindergarten counting: pictures in rows under the words, or picture tiles.
    await page.goto('/session?id=math-K-how-many');
    await page.locator('.answer-tile').first().waitFor({ timeout: 15_000 });
    await scan(page, '/session kindergarten pictures');
    // Picture-and-word choices ("🐘 elephant").
    await page.goto('/session?id=math-K-measure');
    await page.locator('.answer-tile').first().waitFor({ timeout: 15_000 });
    await scan(page, '/session kindergarten picture words');
    // A reading passage, with headings: beside its question on wide screens,
    // behind a Passage / Question switch on narrow ones.
    await page.goto('/session?id=ela-3-reading-informational');
    await page.getByTestId('passage').waitFor({ timeout: 15_000 });
    await scan(page, '/session passage');
    const questionTab = page.getByRole('button', { name: /^Question \d+ of \d+$/ });
    if (await questionTab.isVisible()) {
      await questionTab.click();
      await scan(page, '/session passage question');
    }
    // The answer dialog quotes the cited paragraph; held open while scanned.
    await fillAnyAnswer(page);
    await page.getByRole('button', { name: /submit answer/i }).click();
    await page.getByRole('dialog').hover();
    await scan(page, '/session passage answered');
  });

  test('kid sign-in: class code, error, name and picture steps', async ({ page, request }) => {
    const { loginCode } = await setUpPictureClass(request, 'Mia');
    await page.goto('/class-login');
    await scan(page, '/class-login code');
    expect(await layoutProblems(page), '/class-login code layout').toEqual([]);
    await page.getByLabel('Class code').fill('ZZZZZZ');
    await page.getByRole('button', { name: /^Next/ }).click();
    await page.getByText("We couldn't find that class code").waitFor();
    await scan(page, '/class-login unknown code');
    await page.getByLabel('Class code').fill(loginCode);
    await page.getByRole('button', { name: /^Next/ }).click();
    await page.getByRole('heading', { name: 'Who are you?' }).waitFor();
    await scan(page, '/class-login name');
    await page.getByRole('button', { name: /Mia/ }).click();
    await page.getByRole('group', { name: 'Your pictures' }).getByRole('button').first().click();
    await scan(page, '/class-login pictures');
    expect(await layoutProblems(page), '/class-login pictures layout').toEqual([]);
  });

  test('every student color theme', async ({ page }) => {
    test.setTimeout(180_000);
    await registerAndLoginStudent(page);
    for (const theme of THEMES) {
      await page.goto('/profile');
      await page.getByRole('group', { name: 'Choose a theme' }).getByRole('button', { name: new RegExp(theme) }).click();
      for (const path of ['/dashboard', '/subjects', '/profile', '/help']) {
        await page.goto(path);
        await scan(page, `${theme} ${path}`);
      }
    }
  });

  test('the Library and the book reader, on every theme', async ({ page }) => {
    test.setTimeout(300_000);
    const turnStatus = page.getByRole('navigation', { name: 'Turn the page' }).getByRole('status');
    await registerAndLoginPremiumStudent(page, '2');
    for (const theme of THEMES) {
      await page.goto('/profile');
      await page.getByRole('group', { name: 'Choose a theme' }).getByRole('button', { name: new RegExp(theme) }).click();
      await page.goto('/library');
      await page.getByRole('heading', { name: /shelf/ }).waitFor({ timeout: 15_000 });
      await scan(page, `${theme} /library`);
      await page.goto('/library/the-velveteen-rabbit');
      await expect(turnStatus).toHaveText(/^Page 1 of/, { timeout: 15_000 });
      await scan(page, `${theme} picture book`);
    }
  });

  test('the Library and the book reader, in each state', async ({ page }) => {
    test.setTimeout(300_000);
    const turnStatus = page.getByRole('navigation', { name: 'Turn the page' }).getByRole('status');
    const nextPage = page.getByRole('button', { name: 'Next page' });
    await registerAndLoginStudent(page);
    await page.goto('/library');
    await page.getByText('The Library is part of CogniMesh Premium').waitFor({ timeout: 15_000 });
    await scan(page, '/library locked');
    expect(await layoutProblems(page), '/library locked layout').toEqual([]);

    await registerAndLoginPremiumStudent(page, '2');
    await page.goto('/library/jataka-tales');
    await expect(turnStatus).toHaveText(/^Chapter 1 of 18, page 1 of/, { timeout: 15_000 });
    await nextPage.click();
    await scan(page, 'chapter book, page 2');
    expect(await layoutProblems(page), 'chapter book layout').toEqual([]);
    const onePage = page.getByRole('button', { name: 'One page' });
    if (await onePage.count()) {
      await onePage.click();
      await scan(page, 'chapter book, one page');
      await onePage.click();
    }
    await page.getByRole('button', { name: 'Bigger text' }).click();
    await scan(page, 'chapter book, bigger text');

    await page.goto('/library');
    await page.getByRole('heading', { name: 'Keep reading' }).waitFor({ timeout: 15_000 });
    await scan(page, '/library keep reading');
    expect(await layoutProblems(page), '/library layout').toEqual([]);

    await page.goto('/library/the-story-of-miss-moppet');
    await expect(turnStatus).toHaveText(/^Page 1 of/, { timeout: 15_000 });
    expect(await layoutProblems(page), 'picture book layout').toEqual([]);
    for (let i = 0; i < 40 && (await page.getByTestId('book-finished').count()) === 0; i++) await nextPage.click();
    await page.getByTestId('book-finished').waitFor();
    await scan(page, 'picture book, the end');
  });

  test('help page alert and sent states', async ({ page }) => {
    await registerAndLoginStudent(page);
    await page.goto('/help');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByRole('main').getByRole('alert')).toContainText('at least 10 characters');
    await scan(page, '/help alert');
    await page.getByLabel('Your message').fill('Checking the sent state for accessibility.');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByRole('main').getByRole('status')).toContainText('Your message was sent');
    await scan(page, '/help sent');
  });

  test('skip link moves keyboard focus into the main content', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit does not Tab to links by default');
    await registerAndLoginStudent(page);
    await page.goto('/subjects', { waitUntil: 'networkidle' });
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    // The first few Tab stops can include Next's dev-only overlay.
    for (let i = 0; i < 4 && !(await skip.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press('Tab');
    }
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
  });

  test('every page has its own descriptive title', async ({ page }) => {
    const titles = new Map<string, string>();
    for (const path of ['/login', '/register', '/register/student', '/privacy', '/terms', '/class-login']) {
      await page.goto(path);
      titles.set(path, await page.title());
    }
    await registerAndLoginStudent(page);
    for (const path of ['/dashboard', '/subjects', '/progress', '/awards', '/profile', '/help', '/library', '/library/winnie-the-pooh']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      titles.set(path, await page.title());
    }
    for (const [path, title] of titles) expect(title, path).toMatch(/^.+ — CogniMesh$/);
    expect(new Set(titles.values()).size).toBe(titles.size);
  });

  test('reflow at 320px, text spacing, and text over gradients', async ({ page }) => {
    test.setTimeout(500_000);
    const problems: string[] = [];
    const check = async (name: string) => {
      await page.waitForLoadState('networkidle').catch(() => {});
      problems.push(...(await layoutProblems(page)).map((p) => `${name}: ${p}`));
    };
    for (const path of ['/login', '/register', '/register/student', '/privacy', '/terms']) {
      await page.goto(path);
      await check(path);
    }
    await registerAndLoginStudent(page);
    for (const path of ['/dashboard', '/subjects', '/progress', '/awards', '/profile', '/help']) {
      await page.goto(path);
      await check(path);
    }
    await page.goto('/session?id=ela-6-summarizing');
    await page.locator('.answer-tile').first().waitFor({ timeout: 15_000 });
    await check('/session');
    await page.goto('/session?id=math-3-fractions-number-line');
    await page.locator('.s-card svg[role="img"]').waitFor({ timeout: 15_000 });
    await check('/session number line');
    await page.goto('/session?id=math-3-measure-line-plots');
    await page.locator('.s-card svg[role="img"]').waitFor({ timeout: 15_000 });
    await check('/session ruler or line plot');
    await page.goto('/session?id=math-3-scaled-graphs');
    await page.locator('.s-card svg[role="img"]').waitFor({ timeout: 15_000 });
    await check('/session graph');
    for (const skill of ['math-3-quadrilaterals', 'math-3-partition-shapes', 'math-4-line-plots-fractions', 'math-4-angles-add', 'math-K-compose-shapes', 'math-5-volume-cubes', 'math-5-coordinate-grid', 'math-6-coordinate-plane', 'math-6-polygons-coordinates', 'math-6-data-displays', 'math-8-congruence-similarity', 'math-8-parallel-lines', 'math-8-describe-graphs']) {
      await page.goto(`/session?id=${skill}`);
      await page.locator('.s-card svg[role="img"]').waitFor({ timeout: 15_000 });
      await check(`/session ${skill}`);
    }
    await page.goto('/session?id=math-6-nets-surface-area');
    await page.locator('.s-card h2').waitFor({ timeout: 15_000 });
    await check('/session nets');
    await page.goto('/session?id=math-K-how-many');
    await page.locator('.answer-tile').first().waitFor({ timeout: 15_000 });
    await check('/session kindergarten pictures');
    await page.goto('/session?id=math-K-measure');
    await page.locator('.answer-tile').first().waitFor({ timeout: 15_000 });
    await check('/session kindergarten picture words');
    await page.goto('/session?id=ela-3-reading-literature');
    await page.getByTestId('passage').waitFor({ timeout: 15_000 });
    await check('/session passage');
    // The question side of the narrow-screen switch, which only exists below 1024px.
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /^Question \d+ of \d+$/ }).click();
    await page.setViewportSize(size);
    await check('/session passage question');
    expect(problems).toEqual([]);
  });

  test('teacher pages', async ({ page }) => {
    const res = await page.request.post(`${API_URL}/auth/register/teacher`, {
      data: { email: `a11y-teacher-${Date.now()}@cognimesh.local`, password: 'A11yTeacher123!', displayName: 'A11y Teacher' },
    });
    expect(res.ok()).toBe(true);
    for (const path of ['/dashboard', '/classroom']) {
      await page.goto(path);
      await scan(page, `teacher ${path}`);
    }

    const classroomId = (await (await page.request.post(`${API_URL}/classrooms`, { data: { name: 'A11y Room', gradeLevel: '1' } })).json()).data.id;
    await page.request.post(`${API_URL}/classrooms/${classroomId}/students`, { data: { displayName: 'Noah' } });
    await page.goto('/classroom', { waitUntil: 'networkidle' });
    const panel = page.getByTestId('picture-login-panel');
    await panel.getByRole('button', { name: 'Turn on picture sign-in' }).click();
    await panel.getByRole('button', { name: /Make pictures for 1 student/ }).click();
    await panel.getByTestId('login-card').first().waitFor();
    await scan(page, 'teacher /classroom picture sign-in');
  });
});
