/**
 * Practice-session focus mode (v1.36.3): no app nav while answering, an Exit
 * link instead, a labelled mastery chip, "Question N · up to 20",
 * read-aloud, and wrong-answer feedback that never shows a score drop.
 */
import { test, expect, type Page } from '@playwright/test';
import { API_URL, BASE_URL, registerAndLoginStudent } from './helpers';
import { stubSession } from './session-stub';

const QUESTION = {
  id: 'q_hNTWJZSNzY',
  subject: 'math',
  gradeLevel: '2',
  questionType: 'multiple_choice',
  prompt: { text: '8 + 9 = ?' },
  options: [
    { id: 'a', content: { text: '15' } },
    { id: 'b', content: { text: '16' } },
    { id: 'c', content: { text: '17' } },
    { id: 'd', content: { text: '18' } },
  ],
  explanation: { text: '8 + 9 = 17. Use make-ten: 8 + 2 = 10, then 10 + 7 = 17.' },
  irt: { a: 1, b: 0, c: 0.25 },
  difficultyTier: 'medium',
};

const WRONG = {
  isCorrect: false,
  explanation: QUESTION.explanation,
  meshScore: 31,
  meshScoreDelta: -9,
  xpEarned: 0,
  badgesEarned: [],
  nextQuestion: { ...QUESTION, id: 'q_next', prompt: { text: 'Next one' } },
  sessionComplete: false,
};

const CORRECT = { ...WRONG, isCorrect: true, meshScore: 46, meshScoreDelta: 6, xpEarned: 10 };

const LAST_ANSWER = {
  ...CORRECT,
  nextQuestion: null,
  sessionComplete: true,
  finalStats: { questionsAnswered: 5, correctCount: 4, accuracy: 0.8, durationMs: 90_000, meshScoreChange: 12, xpEarned: 90 },
};

/** A fake speech engine, so read-aloud is testable in any browser and records what it would say. */
async function installFakeSpeech(page: Page) {
  await page.addInitScript(() => {
    const spoken: string[] = [];
    (window as unknown as { __spoken: string[] }).__spoken = spoken;
    class FakeUtterance { text: string; rate = 1; constructor(text: string) { this.text = text; } }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtterance, configurable: true });
    Object.defineProperty(window, 'speechSynthesis', {
      value: { speak: (u: FakeUtterance) => spoken.push(u.text), cancel: () => {} },
      configurable: true,
    });
  });
}

test.describe('Practice session focus mode', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
    await installFakeSpeech(page);
  });

  test('hides app nav while answering and offers Exit back to Home', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, skillName: 'Add within 20', answerResponse: () => WRONG });
    await page.goto('/session?id=stub-skill');
    await expect(page.getByRole('heading', { name: '8 + 9 = ?' })).toBeVisible();

    for (const name of [/awards/i, /progress/i, /subjects/i]) {
      await expect(page.getByRole('link', { name })).toHaveCount(0);
    }
    const exit = page.getByRole('link', { name: /exit practice/i });
    await expect(exit).toBeVisible();
    await exit.click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('link', { name: /awards/i }).first()).toBeVisible();
  });

  test('shows the question count honestly and labels the mastery chip', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, currentMeshScore: 40, answerResponse: () => WRONG });
    await page.goto('/session?id=stub-skill');
    await expect(page.getByText('Question 1', { exact: true })).toBeVisible();
    await expect(page.getByText('Up to 20 questions')).toBeVisible();
    await expect(page.getByText('Mastery 40')).toBeVisible();
    await expect(page.getByText(/% complete/)).toHaveCount(0);
  });

  test('Read aloud speaks the prompt and every choice', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => WRONG });
    await page.goto('/session?id=stub-skill');
    await page.getByRole('button', { name: /read aloud/i }).click();

    const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
    expect(spoken).toHaveLength(1);
    expect(spoken[0]).toBe('8 + 9 = ? A: 15. B: 16. C: 17. D: 18.');
  });

  test('Read aloud reads ordering items in their shuffled screen order, never the answer order', async ({ page }) => {
    const ordering = {
      ...QUESTION,
      id: 'q_G5dNp4hoCO',
      questionType: 'ordering',
      prompt: { text: "Put the stages of a butterfly's life cycle in order." },
      options: undefined,
      items: [
        { id: 'a', content: { text: 'Egg' } },
        { id: 'b', content: { text: 'Caterpillar (larva)' } },
        { id: 'c', content: { text: 'Chrysalis (pupa)' } },
        { id: 'd', content: { text: 'Butterfly' } },
      ],
    };
    await stubSession(page, { firstQuestion: ordering, answerResponse: () => WRONG });
    await page.goto('/session?id=stub-skill');
    const shown = (await page.getByTestId('ordering-palette').getByRole('button').allInnerTexts()).map((t) => t.trim());
    await page.getByRole('button', { name: /read aloud/i }).click();

    const [spoken] = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
    expect(spoken).toContain(shown.map((t) => `${t}.`).join(' '));
    expect(spoken).not.toContain('Egg. Caterpillar (larva). Chrysalis (pupa). Butterfly.');
  });

  test('Hint shows the question’s own first step, tells screen readers it opened, and is recorded', async ({ page }) => {
    const withHint = { ...QUESTION, hint: { text: 'Make ten first: 8 + 2 = 10.' } };
    const submitted = await stubSession(page, { firstQuestion: withHint, answerResponse: () => WRONG });
    await page.goto('/session?id=stub-skill');
    const button = page.getByRole('button', { name: 'Hint', exact: true });
    const region = page.locator('#question-hint');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toHaveAttribute('aria-controls', 'question-hint');
    await expect(region).toHaveAttribute('aria-live', 'polite');
    await expect(region).toBeEmpty();

    await button.click();
    await expect(region).toContainText('Make ten first: 8 + 2 = 10.');
    const hide = page.getByRole('button', { name: 'Hide hint' });
    await expect(hide).toHaveAttribute('aria-expanded', 'true');

    await hide.click();
    await expect(region).toBeEmpty();
    await expect(button).toHaveAttribute('aria-expanded', 'false');

    // Opened and closed again still counts as help.
    await page.getByRole('group', { name: 'Answer choices' }).getByRole('button').filter({ hasText: '17' }).click();
    await page.getByRole('button', { name: /submit answer/i }).click();
    await expect.poll(() => submitted.map((s) => s.hintUsed)).toEqual([true]);
  });

  test('Hint falls back to a general tip for a question without its own', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => WRONG });
    await page.goto('/session?id=stub-skill');
    await page.getByRole('button', { name: 'Hint', exact: true }).click();
    await expect(page.locator('#question-hint')).toContainText('Read the question carefully. What does it ask you to find?');
  });

  test('an answer given without opening the hint is recorded as unassisted', async ({ page }) => {
    const submitted = await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => WRONG });
    await page.goto('/session?id=stub-skill');
    await page.getByRole('group', { name: 'Answer choices' }).getByRole('button').filter({ hasText: '17' }).click();
    await page.getByRole('button', { name: /submit answer/i }).click();
    await expect.poll(() => submitted.map((s) => s.hintUsed)).toEqual([false]);
  });

  test('Read aloud adds the hint only while it is open', async ({ page }) => {
    const withHint = { ...QUESTION, hint: { text: 'Make ten first: 8 + 2 = 10.' } };
    await stubSession(page, { firstQuestion: withHint, answerResponse: () => WRONG });
    await page.goto('/session?id=stub-skill');
    const readAloud = page.getByRole('button', { name: /read aloud/i });
    await readAloud.click();
    await page.getByRole('button', { name: 'Hint', exact: true }).click();
    await readAloud.click();

    const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
    expect(spoken).toEqual([
      '8 + 9 = ? A: 15. B: 16. C: 17. D: 18.',
      '8 + 9 = ? A: 15. B: 16. C: 17. D: 18. Hint: Make ten first: 8 + 2 = 10.',
    ]);
  });

  test('a wrong answer encourages, keeps the question visible, and hides the score drop', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => WRONG });
    await page.goto('/session?id=stub-skill');
    await page.getByRole('group', { name: 'Answer choices' }).getByRole('button').filter({ hasText: '16' }).click();
    await page.getByRole('button', { name: /submit answer/i }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Not quite!')).toBeVisible();
    await expect(dialog.getByText(/mistakes help you learn/i)).toBeVisible();
    await expect(dialog.getByText(QUESTION.explanation.text)).toBeVisible();
    // A line may break after an operator, never before one.
    expect(await dialog.locator('#wrong-answer-explanation').textContent()).toContain('8\u00A0+ 9\u00A0= 17');
    await expect(dialog.getByText('😔')).toHaveCount(0);
    await expect(dialog.getByText(/-9|−9|→ 31/)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: '8 + 9 = ?' })).toBeVisible();
    // Behind the (unblurred) dialog, the chip doesn't fall either.
    await expect(page.getByText('Mastery 40')).toBeVisible();
    await expect(page.getByText('Mastery 31')).toHaveCount(0);
  });

  test('if the session has moved past the question (409), the page reloads into the one it waits on', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => WRONG });
    await page.route(`${API_URL}/sessions/sess-stub/answers`, (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({
            status: 409,
            headers: { 'Access-Control-Allow-Origin': BASE_URL, 'Access-Control-Allow-Credentials': 'true' },
            json: { code: 'QUESTION_CLOSED', message: 'This question is no longer open. Refresh the page to keep going.' },
          })
        : route.fallback()
    );
    let starts = 0;
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url() === `${API_URL}/sessions`) starts++;
    });
    await page.goto('/session?id=stub-skill');
    await expect(page.getByRole('heading', { name: '8 + 9 = ?' })).toBeVisible();
    expect(starts).toBe(1);

    await page.getByRole('group', { name: 'Answer choices' }).getByRole('button').filter({ hasText: '16' }).click();
    await page.getByRole('button', { name: /submit answer/i }).click();

    await expect.poll(() => starts).toBe(2);
    await expect(page.getByRole('heading', { name: '8 + 9 = ?' })).toBeVisible();
    await expect(page.getByText(/no longer open/i)).toHaveCount(0);
  });

  async function answerCorrectly(page: Page) {
    await page.getByRole('group', { name: 'Answer choices' }).getByRole('button').filter({ hasText: '17' }).click();
    await page.getByRole('button', { name: /submit answer/i }).click();
  }

  test('a correct answer gets the same pop-up as a wrong one, in green, and moves on by itself', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => CORRECT });
    await page.goto('/session?id=stub-skill');
    await answerCorrectly(page);

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Correct!' })).toBeVisible();
    await expect(dialog.getByText(QUESTION.explanation.text)).toBeVisible();
    await expect(dialog.getByText('+10 XP')).toBeVisible();
    await expect(dialog.getByRole('button', { name: /next question/i })).toBeFocused();

    // No tap: it closes itself and the next question comes up.
    await expect(page.getByRole('heading', { name: 'Next one' })).toBeVisible({ timeout: 6_000 });
    await expect(dialog).toHaveCount(0);
  });

  test('the last answer of a session ends in a celebration', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => LAST_ANSWER });
    await page.goto('/session?id=stub-skill');
    await answerCorrectly(page);

    await expect(page.getByRole('heading', { name: 'Session Complete!' })).toBeVisible();
    await expect(page.getByTestId('confetti')).toBeAttached();
  });

  test('no confetti for anyone who prefers reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => LAST_ANSWER });
    await page.goto('/session?id=stub-skill');
    await answerCorrectly(page);

    await expect(page.getByRole('heading', { name: 'Session Complete!' })).toBeVisible();
    await expect(page.getByTestId('confetti')).toHaveCount(0);
  });

  test('an ended session explains itself instead of reloading, which could end another tab\'s session', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => WRONG });
    await page.route(`${API_URL}/sessions/sess-stub/answers`, (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({
            status: 409,
            headers: { 'Access-Control-Allow-Origin': BASE_URL, 'Access-Control-Allow-Credentials': 'true' },
            json: { code: 'SESSION_ENDED', message: 'This practice session has ended. Refresh the page to keep going.' },
          })
        : route.fallback()
    );
    let starts = 0;
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url() === `${API_URL}/sessions`) starts++;
    });
    await page.goto('/session?id=stub-skill');
    await answerCorrectly(page);

    // Scoped to <p>: under `next dev`, the error overlay repeats the message.
    await expect(page.locator('p', { hasText: /practice session has ended/i })).toBeVisible();
    expect(starts).toBe(1);
  });

  test('pointing at the correct-answer pop-up holds it open for a slow reader', async ({ page }) => {
    await stubSession(page, { firstQuestion: QUESTION, answerResponse: () => CORRECT });
    await page.goto('/session?id=stub-skill');
    await answerCorrectly(page);

    const dialog = page.getByRole('dialog');
    const heading = dialog.getByRole('heading', { name: 'Correct!' });
    const box = (await heading.boundingBox())!;
    await page.mouse.move(box.x + 5, box.y + 5);
    await page.mouse.move(box.x + 15, box.y + 10);
    await page.waitForTimeout(4_000);
    await expect(dialog.getByRole('heading', { name: 'Correct!' })).toBeVisible();

    await dialog.getByRole('button', { name: /next question/i }).click();
    await expect(page.getByRole('heading', { name: 'Next one' })).toBeVisible();
  });
});
