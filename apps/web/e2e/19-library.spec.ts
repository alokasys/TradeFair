/**
 * The Library (v1.104.0): premium students read real books a page at a time.
 * A picture book turns a page per picture; a chapter book flows across
 * chapters. On wide screens a spread lights one page at a time, and One page
 * shows just one. The place is saved as the student reads. Free students see
 * the Library locked, and the API refuses them.
 */
import { type Page, expect, test } from '@playwright/test';
import { API_URL, registerAndLoginPremiumStudent, registerAndLoginStudent } from './helpers';

const PICTURE_BOOK = 'the-tale-of-peter-rabbit';
const CHAPTER_BOOK = 'jataka-tales';

const wide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;
const status = (page: Page) => page.getByRole('navigation', { name: 'Turn the page' }).getByRole('status');
const next = (page: Page) => page.getByRole('button', { name: 'Next page' });
const previous = (page: Page) => page.getByRole('button', { name: 'Previous page' });
const leftPage = (page: Page) => page.getByTestId('book-page-left');
const rightPage = (page: Page) => page.getByTestId('book-page-right');

async function openBook(page: Page, id: string) {
  await page.goto(`/library/${id}`);
  await expect(status(page)).toHaveText(/^(Chapter \d+ of \d+, page|Page) \d+ of \d+$/, { timeout: 15_000 });
}

async function pageNumber(page: Page): Promise<number> {
  return Number(/page (\d+) of/i.exec(await status(page).innerText())![1]);
}

/** Presses Next until the status matches, or gives up after `max` presses. */
async function nextUntil(page: Page, want: RegExp, max = 60) {
  for (let i = 0; i < max; i++) {
    // Between chapters the status says "Opening the book…" until the next one loads.
    await expect(status(page)).toHaveText(/\d+ of \d+$/);
    if (want.test(await status(page).innerText())) break;
    await next(page).click();
  }
  await expect(status(page)).toHaveText(want);
}

test.describe('Library — free students', () => {
  test('see it locked on Home, on the shelves and in a book, and the API refuses them', async ({ page }) => {
    await registerAndLoginStudent(page, '2');
    await expect(page.getByTestId('library-card')).toContainText('Premium');

    await page.goto('/library');
    await expect(page.getByText('The Library is part of CogniMesh Premium')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('group', { name: 'Choose a shelf' })).toHaveCount(0);

    await page.goto(`/library/${PICTURE_BOOK}`);
    await expect(page.getByText('The Library is part of CogniMesh Premium')).toBeVisible({ timeout: 15_000 });
    await expect(next(page)).toHaveCount(0);

    expect((await page.request.get(`${API_URL}/books/progress`)).status()).toBe(403);
    const save = await page.request.put(`${API_URL}/books/${PICTURE_BOOK}/progress`, { data: { chapter: 0, block: 0, percent: 1 } });
    expect(save.status()).toBe(403);
  });
});

test.describe('Library — premium students', () => {
  test('opens on their own grade, and moves between shelves', async ({ page }) => {
    await registerAndLoginPremiumStudent(page, '3');
    await expect(page.getByTestId('library-card')).toContainText('Read a book');
    await expect(page.getByTestId('library-card')).not.toContainText('Premium');
    await page.getByTestId('library-card').click();

    await expect(page.getByRole('heading', { name: 'Grade 3 shelf (your grade)' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('link', { name: /Winnie-the-Pooh/ })).toBeVisible();
    await page.getByRole('button', { name: /Ready for more\? Grade 4/ }).click();
    await expect(page.getByRole('heading', { name: 'Grade 4 shelf' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Alice's Adventures in Wonderland/ })).toBeVisible();
    const shelves = page.getByRole('group', { name: 'Choose a shelf' });
    await shelves.getByRole('button', { name: 'Pre-K' }).click();
    await expect(shelves.getByRole('button', { name: 'Pre-K' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { name: 'Pre-K shelf' })).toBeVisible();
    await page.getByRole('link', { name: /The Story of Miss Moppet/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'The Story of Miss Moppet' })).toBeVisible();
    await expect(status(page)).toHaveText(/^Page 1 of \d+$/, { timeout: 15_000 });
  });

  test('a picture book turns with the buttons, the arrow keys and a swipe', async ({ page }) => {
    await registerAndLoginPremiumStudent(page, 'K');
    await openBook(page, PICTURE_BOOK);
    await expect(previous(page)).toBeDisabled();
    await expect(leftPage(page)).toContainText('Once upon a time there were four little Rabbits');

    await next(page).click();
    await expect(status(page)).toHaveText(/^Page 2 of/);
    await page.keyboard.press('ArrowRight');
    await expect(status(page)).toHaveText(/^Page 3 of/);
    await page.keyboard.press('ArrowLeft');
    await expect(status(page)).toHaveText(/^Page 2 of/);

    const box = (await leftPage(page).boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.8, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, y, { steps: 6 });
    await page.mouse.up();
    await expect(status(page)).toHaveText(/^Page 3 of/);

    // Every picture on the lit page is described.
    const alts = await leftPage(page).locator('img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('alt') ?? ''));
    for (const alt of alts) expect(alt.length).toBeGreaterThan(10);
  });

  test('on a wide screen, a spread lights one page at a time, and One page shows one', async ({ page }) => {
    test.skip(!wide(page), 'spreads are for screens 1024px and wider');
    await registerAndLoginPremiumStudent(page, 'K');
    await openBook(page, PICTURE_BOOK);
    await expect(leftPage(page)).toHaveAttribute('data-lit', 'true');
    await expect(rightPage(page)).toHaveAttribute('data-lit', 'false');

    // Next first moves the light to the facing page, then turns the leaf.
    await next(page).click();
    await expect(status(page)).toHaveText(/^Page 2 of/);
    await expect(rightPage(page)).toHaveAttribute('data-lit', 'true');
    await next(page).click();
    await expect(status(page)).toHaveText(/^Page 3 of/);
    await expect(leftPage(page)).toHaveAttribute('data-lit', 'true');

    // Tapping a page lights it.
    await rightPage(page).click();
    await expect(status(page)).toHaveText(/^Page 4 of/);
    await leftPage(page).click();
    await expect(status(page)).toHaveText(/^Page 3 of/);

    const onePage = page.getByRole('button', { name: 'One page' });
    await onePage.click();
    await expect(onePage).toHaveAttribute('aria-pressed', 'true');
    await expect(rightPage(page)).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('button', { name: 'One page' })).toHaveAttribute('aria-pressed', 'true', { timeout: 15_000 });
    await expect(rightPage(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'One page' }).click();
    await expect(rightPage(page)).toBeVisible();
  });

  test('a phone shows one page, with no One page switch', async ({ page }) => {
    test.skip(wide(page), 'phones and tablets show one page');
    await registerAndLoginPremiumStudent(page, 'K');
    await openBook(page, PICTURE_BOOK);
    await expect(rightPage(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'One page' })).toHaveCount(0);
    // The page fits the screen, buttons and all.
    const nav = (await page.getByRole('navigation', { name: 'Turn the page' }).boundingBox())!;
    expect(nav.y + nav.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  });

  test('a chapter book crosses chapters, keeps the place across a reload, and ends', async ({ page }) => {
    test.setTimeout(120_000);
    await registerAndLoginPremiumStudent(page, '2');
    await openBook(page, CHAPTER_BOOK);
    await expect(status(page)).toHaveText(/^Chapter 1 of 17, page 1 of \d+$/);
    await expect(page.getByRole('heading', { name: 'Chapter 1: The Monkey and the Crocodile' })).toBeVisible();

    const saved = page.waitForResponse(
      (r) => r.url().endsWith(`/books/${CHAPTER_BOOK}/progress`) && r.request().method() === 'PUT' && r.request().postDataJSON().chapter === 1
    );
    await nextUntil(page, /^Chapter 2 of 17, page 1 of/);
    expect((await saved).status()).toBe(200);

    // Back across the chapter boundary lands on the last page of chapter 1.
    await previous(page).click();
    await expect(status(page)).toHaveText(/^Chapter 1 of 17, page (\d+) of \1$/);
    await next(page).click();
    await expect(status(page)).toHaveText(/^Chapter 2 of 17, page 1 of/);

    await page.reload();
    await expect(status(page)).toHaveText(/^Chapter 2 of 17, page 1 of/, { timeout: 15_000 });

    await page.goto('/library');
    const keepReading = page.getByRole('region', { name: 'Keep reading' });
    await expect(keepReading.getByRole('link', { name: /Jataka Tales/ })).toContainText('% read', { timeout: 15_000 });
    await page.goto('/dashboard');
    await expect(page.getByTestId('library-card')).toContainText('Keep reading your book');

    await openBook(page, CHAPTER_BOOK);
    await page.getByLabel('Chapter', { exact: true }).selectOption({ label: '17. Why the Owl Is Not King of the Birds' });
    await expect(status(page)).toHaveText(/^Chapter 17 of 17, page 1 of/);
    const finished = page.waitForResponse(
      (r) => r.url().endsWith(`/books/${CHAPTER_BOOK}/progress`) && r.request().method() === 'PUT' && r.request().postDataJSON().finished === true
    );
    for (let i = 0; i < 20 && (await page.getByTestId('book-finished').count()) === 0; i++) await next(page).click();
    await expect(page.getByTestId('book-finished')).toContainText('You finished Jataka Tales');
    await expect(next(page)).toBeDisabled();
    expect((await finished).status()).toBe(200);

    await page.goto('/library');
    await page.getByRole('group', { name: 'Choose a shelf' }).getByRole('button', { name: '2' }).click();
    await expect(page.getByRole('link', { name: /Jataka Tales/ })).toContainText('Finished', { timeout: 15_000 });
  });

  test('bigger text makes more pages, and the setting is remembered', async ({ page }) => {
    await registerAndLoginPremiumStudent(page, '8');
    await openBook(page, 'the-strange-case-of-dr-jekyll-and-mr-hyde');
    const pagesAt = async () => Number(/of (\d+)$/.exec(await status(page).innerText())![1]);
    const before = await pagesAt();
    await page.getByRole('button', { name: 'Bigger text' }).click();
    await page.getByRole('button', { name: 'Bigger text' }).click();
    await expect.poll(pagesAt).toBeGreaterThan(before);
    const bigger = await pagesAt();
    await page.reload();
    await expect(status(page)).toHaveText(/^Chapter 1 of 10/, { timeout: 15_000 });
    await expect.poll(pagesAt).toBe(bigger);
    expect(await pageNumber(page)).toBe(1);
  });

  test('turns without the moving leaf when the system asks for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await registerAndLoginPremiumStudent(page, 'K');
    await openBook(page, PICTURE_BOOK);
    for (let i = 0; i < 3; i++) {
      await next(page).click();
      await expect(page.locator('.book-leaf')).toHaveCount(0);
    }
    await expect(status(page)).toHaveText(/^Page 4 of/);
  });

  test('the API keeps a place only inside a real book', async ({ page }) => {
    await registerAndLoginPremiumStudent(page, '4');
    const put = (book: string, data: object) => page.request.put(`${API_URL}/books/${book}/progress`, { data });
    expect((await put('no-such-book', { chapter: 0, block: 0, percent: 1 })).status()).toBe(404);
    expect((await put(CHAPTER_BOOK, { chapter: 17, block: 0, percent: 1 })).status()).toBe(400);
    expect((await put(CHAPTER_BOOK, { chapter: 0, block: 0, percent: 101 })).status()).toBe(400);
    expect((await put(CHAPTER_BOOK, { chapter: 3, block: 5, percent: 20 })).status()).toBe(200);
    const list = (await (await page.request.get(`${API_URL}/books/progress`)).json()).data as Array<{ bookId: string; chapter: number }>;
    expect(list.find((p) => p.bookId === CHAPTER_BOOK)?.chapter).toBe(3);
  });
});
