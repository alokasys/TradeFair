/**
 * Reading passages (v1.102.0). A passage's questions come one after another,
 * in order, with the passage beside them on wide screens and behind a
 * Passage / Question switch on narrow ones. After an answer, the passage
 * marks the paragraphs its explanation cites, and the dialog quotes one or two.
 * Read passage speaks the title, then each paragraph after its heading.
 */
import { type Page, expect, test } from '@playwright/test';
import { fillAnyAnswer, registerAndLoginStudent } from './helpers';

const wide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;
const passage = (page: Page) => page.getByTestId('passage');
const questionTab = (page: Page) => page.getByRole('button', { name: /^Question \d+ of \d+$/ });
const position = (page: Page) => page.getByText(/^Question \d+ of \d+ about this passage$/);

async function readPosition(page: Page): Promise<[number, number]> {
  const text = wide(page) ? await position(page).innerText() : await questionTab(page).innerText();
  const [, k, n] = /Question (\d+) of (\d+)/.exec(text)!;
  return [Number(k), Number(n)];
}

/** The paragraphs a text cites, as the page reads them: "paragraph 3", "paragraphs 2 and 4", "paragraphs 1 to 3". */
function cited(text: string, paragraphs: number): number[] {
  const found = new Set<number>();
  for (const m of text.matchAll(/\b(?:paragraph|stanza)s?\s+(\d+(?:\s*(?:,|and|or|to|–|-)\s*\d+)*)/gi)) {
    const parts = m[1]!.split(/\s*(,|and|or|to|–|-)\s*/);
    let last = 0;
    for (let k = 0; k < parts.length; k += 2) {
      const n = Number(parts[k]);
      const from = k > 0 && /^(to|–|-)$/.test(parts[k - 1]!) ? last + 1 : n;
      for (let x = from; x <= n; x++) if (x >= 1 && x <= paragraphs) found.add(x);
      last = n;
    }
  }
  return [...found].sort((a, b) => a - b);
}

/** Answers the question on screen and returns the cited paragraph numbers, after checking the evidence shown for them. */
async function answerAndCheckEvidence(page: Page): Promise<number[]> {
  await fillAnyAnswer(page);
  await page.getByRole('button', { name: /submit answer/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible({ timeout: 10_000 });
  // Holds the correct-answer card open while it's checked.
  await dialog.hover();
  const explanation = await dialog.locator('[id$="-answer-explanation"]').innerText();
  const paragraphs = await passage(page).locator('[data-paragraph]').evaluateAll((els) => els.map((e) => e.querySelector('p:last-child')?.textContent ?? ''));
  const evidence = cited(explanation, paragraphs.length);
  if (evidence.length) {
    await expect(passage(page).locator('[data-evidence]')).toHaveCount(evidence.length);
    const quote = dialog.getByTestId('evidence');
    if (evidence.length <= 2) {
      await expect(quote).toBeVisible();
      await expect(quote).toContainText(paragraphs[evidence[0]! - 1]!.replace(/\s+/g, ' ').trim().slice(0, 40));
    } else {
      // Too many to quote: the explanation sums them up and the passage marks them.
      await expect(quote).toHaveCount(0);
    }
  }
  await dialog.getByRole('button', { name: /next question/i }).click();
  await expect(dialog).toBeHidden();
  return evidence;
}

test.describe('Reading passages', () => {
  test("serves a passage's questions in order beside it, quoting the evidence, then starts a new passage", async ({ page }) => {
    test.setTimeout(150_000);
    await registerAndLoginStudent(page, '3');
    await page.goto('/session?id=ela-3-reading-literature');
    await expect(passage(page)).toBeVisible({ timeout: 15_000 });
    const title = await passage(page).locator('h2').innerText();
    await expect(page.getByRole('status').filter({ hasText: `New passage: ${title}.` })).toBeAttached();

    if (wide(page)) {
      // Side by side: the question is on screen with the passage.
      await expect(position(page)).toBeVisible();
    } else {
      // A new passage opens on the passage; the question is one tap away.
      await expect(page.getByRole('button', { name: 'Passage', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(position(page)).toBeHidden();
      await questionTab(page).click();
      await expect(passage(page)).toBeHidden();
    }

    const [first, count] = await readPosition(page);
    expect(first).toBe(1);
    expect(count).toBeGreaterThanOrEqual(4);
    let citations = 0;
    for (let k = 1; k <= count; k++) {
      await expect(position(page)).toHaveText(`Question ${k} of ${count} about this passage`);
      await expect(passage(page).locator('h2')).toHaveText(title);
      // The next question about the same passage opens on the question.
      if (!wide(page)) await expect(questionTab(page)).toHaveAttribute('aria-pressed', 'true');
      citations += (await answerAndCheckEvidence(page)).length;
    }
    expect(citations, 'explanations cite paragraphs').toBeGreaterThan(0);

    // Every question of the first passage answered: a different passage starts, on the passage.
    await expect(passage(page).locator('h2')).not.toHaveText(title, { timeout: 10_000 });
    await expect(passage(page)).toBeVisible();
    const next = await passage(page).locator('h2').innerText();
    await expect(page.getByRole('status').filter({ hasText: `New passage: ${next}.` })).toBeAttached();
    if (!wide(page)) await questionTab(page).click();
    await expect(position(page)).toHaveText(/^Question 1 of \d+ about this passage$/);
  });

  test('Read passage speaks the title, then each paragraph after its heading', async ({ page }) => {
    await page.addInitScript(() => {
      const said: string[] = [];
      (window as unknown as { said: string[] }).said = said;
      SpeechSynthesis.prototype.speak = function (u: SpeechSynthesisUtterance) {
        said.push(u.text);
      };
    });
    await registerAndLoginStudent(page, '3');
    await page.goto('/session?id=ela-3-reading-informational');
    await expect(passage(page)).toBeVisible({ timeout: 15_000 });
    const expected = await passage(page).evaluate((article) => {
      const out = [article.querySelector('h2')!.textContent!.trim()];
      let heading = '';
      for (const el of Array.from(article.querySelectorAll('h3, [data-paragraph]'))) {
        if (el.tagName === 'H3') heading = el.textContent!.trim();
        else {
          const text = el.querySelector('p:last-child')!.textContent!;
          out.push(heading ? `${heading}. ${text}` : text);
          heading = '';
        }
      }
      return out;
    });
    await passage(page).getByRole('button', { name: 'Read passage' }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { said: string[] }).said)).toEqual(expected);
  });
});
