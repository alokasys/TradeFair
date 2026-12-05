import { test, expect, type Page } from '@playwright/test';
import { registerAndLoginStudent } from './helpers';
import { stubSession } from './session-stub';

/**
 * One test per question type, each pinned to a single real question from the
 * bank (ids below). The two session endpoints are stubbed so every run gets
 * exactly that type — the adaptive engine otherwise picks questions at
 * random, which is why 06-session can't guarantee it sees each type.
 *
 * Each test checks what the student sees and what the page sends:
 *   - the right controls render (not a blank card or a stray text box);
 *   - Submit stays disabled until the answer is complete;
 *   - the submitted `answer` has the exact shape the API grades — those
 *     shapes are pinned on the API side by session.service.test.ts's
 *     evaluateAnswer cases, so the two suites together cover the round trip;
 *   - the question and its options stay on screen beside the wrong-answer
 *     feedback. Until v1.35.12 the whole card unmounted after every submit;
 *   - ordering/matching never display in the order they arrive in. The API
 *     also shuffles them and masks their ids per session; these fixtures
 *     list items in answer order, the worst case for the page's own shuffle.
 *     Until v1.35.12 that shuffle was a no-op for sequential ids.
 */

const NEXT_QUESTION = {
  id: 'q_next',
  subject: 'math',
  gradeLevel: '2',
  questionType: 'multiple_choice',
  prompt: { text: 'Next question placeholder' },
  options: [
    { id: 'a', content: { text: '1' } },
    { id: 'b', content: { text: '2' } },
  ],
  explanation: { text: '' },
  irt: { a: 1, b: 0, c: 0.25 },
  difficultyTier: 'medium',
};

function base(id: string, questionType: string, prompt: string, explanation: string) {
  return {
    id,
    subject: 'math',
    gradeLevel: '2',
    questionType,
    prompt: { text: prompt },
    explanation: { text: explanation },
    irt: { a: 1, b: 0, c: 0.25 },
    difficultyTier: 'medium',
  };
}

const QUESTIONS = {
  multiple_choice: {
    ...base('q_hNTWJZSNzY', 'multiple_choice', '8 + 9 = ?', '8 + 9 = 17.'),
    options: [
      { id: 'a', content: { text: '15' } },
      { id: 'b', content: { text: '16' } },
      { id: 'c', content: { text: '17' } },
      { id: 'd', content: { text: '18' } },
    ],
  },
  true_false: {
    ...base('q_D21hl5PN1w', 'true_false', 'Every number that ends in 0, 2, 4, 6, or 8 is even.', 'Its ones digit decides it.'),
    options: [
      { id: 'a', content: { text: 'True' } },
      { id: 'b', content: { text: 'False' } },
    ],
  },
  multi_select: {
    ...base('q_1lRe7kste-', 'multi_select', 'Which of these add up to 8? Select all that are correct.', '5 + 3 and 4 + 4.'),
    options: [
      { id: 'a', content: { text: '5 + 3' } },
      { id: 'b', content: { text: '6 + 1' } },
      { id: 'c', content: { text: '4 + 4' } },
      { id: 'd', content: { text: '7 + 0' } },
    ],
  },
  fill_blank: base(
    'q_xG73PNcSe3',
    'fill_blank',
    'Combine "sun" and "flower" to make one compound word: ____',
    '"sun" + "flower" = "sunflower".'
  ),
  // Listed in their correct order, the worst case for the palette shuffle.
  ordering: {
    ...base('q_G5dNp4hoCO', 'ordering', "Put the stages of a butterfly's life cycle in order.", 'Egg, caterpillar, chrysalis, butterfly.'),
    items: [
      { id: 'a', content: { text: 'Egg' } },
      { id: 'b', content: { text: 'Caterpillar (larva)' } },
      { id: 'c', content: { text: 'Chrysalis (pupa)' } },
      { id: 'd', content: { text: 'Butterfly' } },
    ],
  },
  matching: {
    ...base('q_uc5O5hcJjm', 'matching', 'Match each number to its tens and ones.', '84 = 8 tens + 4 ones.'),
    // The two sides arrive separately, with per-session ids (readable
    // stand-ins here). Listed so that index i on the left matches index i on
    // the right, the worst case for the right column's shuffle.
    leftItems: [
      { id: 'cL84', content: { text: '84' } },
      { id: 'cL29', content: { text: '29' } },
      { id: 'cL51', content: { text: '51' } },
    ],
    rightItems: [
      { id: 'cR84', content: { text: '8 tens, 4 ones' } },
      { id: 'cR29', content: { text: '2 tens, 9 ones' } },
      { id: 'cR51', content: { text: '5 tens, 1 one' } },
    ],
  },
} as const;

type QuestionType = keyof typeof QUESTIONS;

/** Opens a session whose first question is `type`, and records what the page submits. */
async function openSessionWith<T extends QuestionType>(page: Page, type: T) {
  const question = QUESTIONS[type];
  const submitted = await stubSession(page, {
    firstQuestion: question,
    skillName: `Stub ${type}`,
    answerResponse: () => ({
      isCorrect: false,
      explanation: question.explanation,
      meshScore: 35,
      meshScoreDelta: -5,
      xpEarned: 0,
      badgesEarned: [],
      nextQuestion: NEXT_QUESTION,
      sessionComplete: false,
    }),
  });

  await page.goto('/session?id=stub-skill');
  await expect(page.getByRole('heading', { name: question.prompt.text })).toBeVisible();
  return { question, submitted };
}

const submitButton = (page: Page) => page.getByRole('button', { name: /submit answer/i });

/** After a (stubbed wrong) submit: feedback is shown and the question card is still there. */
async function expectQuestionStillVisible(page: Page, prompt: string, tiles: number) {
  await expect(page.getByText('Not quite!')).toBeVisible();
  await expect(page.getByRole('heading', { name: prompt })).toBeVisible();
  await expect(page.locator('main .answer-tile')).toHaveCount(tiles);
}

test.describe('Every question type renders, answers and submits correctly', () => {
  test.beforeEach(async ({ page }) => {
    await registerAndLoginStudent(page);
  });

  test('multiple_choice: four tiles, one pick, submits the option id', async ({ page }) => {
    const { question, submitted } = await openSessionWith(page, 'multiple_choice');
    const choices = page.getByRole('group', { name: 'Answer choices' }).getByRole('button');
    await expect(choices).toHaveCount(4);
    await expect(submitButton(page)).toBeDisabled();

    await choices.filter({ hasText: '16' }).click();
    await choices.filter({ hasText: '17' }).click();
    await expect(choices.filter({ hasText: '17' })).toHaveAttribute('aria-pressed', 'true');
    await expect(choices.filter({ hasText: '16' })).toHaveAttribute('aria-pressed', 'false');
    await submitButton(page).click();

    await expect.poll(() => submitted).toEqual([{ questionId: question.id, answer: 'c', timeToAnswerMs: expect.any(Number), hintUsed: false }]);
    await expectQuestionStillVisible(page, question.prompt.text, 4);
  });

  test('true_false: True and False tiles, submits the option id', async ({ page }) => {
    const { question, submitted } = await openSessionWith(page, 'true_false');
    const choices = page.getByRole('group', { name: 'Answer choices' }).getByRole('button');
    await expect(choices).toHaveCount(2);
    await expect(choices.filter({ hasText: 'True' })).toBeVisible();
    await expect(choices.filter({ hasText: 'False' })).toBeVisible();
    await expect(submitButton(page)).toBeDisabled();

    await choices.filter({ hasText: 'True' }).click();
    await submitButton(page).click();

    await expect.poll(() => submitted.map((s) => s.answer)).toEqual(['a']);
    await expectQuestionStillVisible(page, question.prompt.text, 2);
  });

  test('multi_select: checkbox tiles that toggle, submits every checked id', async ({ page }) => {
    const { question, submitted } = await openSessionWith(page, 'multi_select');
    await expect(page.getByText('Select all that apply')).toBeVisible();
    const choices = page.getByRole('group', { name: 'Select all that apply' }).getByRole('button');
    await expect(choices).toHaveCount(4);
    await expect(submitButton(page)).toBeDisabled();

    await choices.filter({ hasText: '5 + 3' }).click();
    await choices.filter({ hasText: '6 + 1' }).click();
    await choices.filter({ hasText: '6 + 1' }).click();
    await choices.filter({ hasText: '4 + 4' }).click();
    await expect(choices.filter({ hasText: '6 + 1' })).toHaveAttribute('aria-pressed', 'false');
    await submitButton(page).click();

    await expect.poll(() => submitted.map((s) => [...(s.answer as string[])].sort())).toEqual([['a', 'c']]);
    await expectQuestionStillVisible(page, question.prompt.text, 4);
  });

  test('fill_blank: a text box (no tiles), Enter submits the typed answer', async ({ page }) => {
    const { question, submitted } = await openSessionWith(page, 'fill_blank');
    const input = page.getByRole('textbox', { name: 'Your answer' });
    await expect(input).toBeVisible();
    await expect(page.locator('main .answer-tile')).toHaveCount(0);
    await expect(submitButton(page)).toBeDisabled();

    await input.fill('   ');
    await expect(submitButton(page)).toBeDisabled();
    await input.fill('sunflower');
    await expect(submitButton(page)).toBeEnabled();
    await input.press('Enter');

    await expect.poll(() => submitted.map((s) => s.answer)).toEqual(['sunflower']);
    await expect(page.getByText('Not quite!')).toBeVisible();
    await expect(page.getByRole('heading', { name: question.prompt.text })).toBeVisible();
    await expect(input).toHaveValue('sunflower');
    await expect(input).toBeDisabled();
  });

  test('ordering: shuffled palette, picks build the order, submits ids in picked order', async ({ page }) => {
    const { question, submitted } = await openSessionWith(page, 'ordering');
    const palette = page.getByTestId('ordering-palette').getByRole('button');
    const picked = page.getByTestId('ordering-picked').getByRole('button');
    await expect(palette).toHaveCount(4);
    await expect(submitButton(page)).toBeDisabled();

    // The palette never shows items in the order they arrived in.
    const shown = await palette.allInnerTexts();
    expect(shown.map((t) => t.trim())).not.toEqual(question.items.map((i) => i.content.text));

    for (const item of question.items) {
      await page.getByTestId('ordering-palette').getByRole('button', { name: item.content.text, exact: true }).click();
    }
    await expect(palette).toHaveCount(0);
    await expect(picked).toHaveCount(4);

    // Taking one back returns it to the palette and disables Submit again.
    await picked.filter({ hasText: 'Butterfly' }).click();
    await expect(palette).toHaveCount(1);
    await expect(submitButton(page)).toBeDisabled();
    await palette.filter({ hasText: 'Butterfly' }).click();

    await submitButton(page).click();
    await expect.poll(() => submitted.map((s) => s.answer)).toEqual([['a', 'b', 'c', 'd']]);
    await expectQuestionStillVisible(page, question.prompt.text, 4);
  });

  test('matching: pick left then right, submits every left:right pair', async ({ page }) => {
    const { question, submitted } = await openSessionWith(page, 'matching');
    const left = page.getByTestId('matching-left').getByRole('button');
    const right = page.getByTestId('matching-right').getByRole('button');
    await expect(left).toHaveCount(3);
    await expect(right).toHaveCount(3);
    // The right column must not line up with the left.
    const rightShown = (await right.allInnerTexts()).map((t) => t.trim());
    expect(rightShown).not.toEqual(question.rightItems.map((r) => r.content.text));
    // Right side can't be picked until a left item is.
    await expect(right.first()).toBeDisabled();
    await expect(submitButton(page)).toBeDisabled();

    for (const [i, l] of question.leftItems.entries()) {
      const r = question.rightItems[i]!;
      await left.filter({ hasText: l.content.text }).click();
      await right.filter({ hasText: r.content.text }).click();
      await expect(left.filter({ hasText: l.content.text })).toContainText(`→ ${r.content.text}`);
    }
    await submitButton(page).click();

    await expect.poll(() => submitted.map((s) => [...(s.answer as string[])].sort())).toEqual([['cL29:cR29', 'cL51:cR51', 'cL84:cR84']]);
    await expectQuestionStillVisible(page, question.prompt.text, 6);
  });
});
