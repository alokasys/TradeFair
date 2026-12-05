/**
 * Help & feedback (v1.54.0): a signed-in user sends feedback or a help
 * request from /help. The API emails it to the support inbox, with the
 * account's email as Reply-To, and emails a copy to that account. These
 * tests follow the whole flow into Mailpit, which ./start-local.sh runs as
 * the local SMTP server, and read both emails back from its API.
 */
import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { API_URL, logout, registerAndLoginStudent } from './helpers';

const MAILPIT_URL = process.env.MAILPIT_URL ?? 'http://localhost:8025';
const SUPPORT_EMAIL = 'admin.alokasys@gmail.com';

interface MailSummary {
  ID: string;
  To: Array<{ Address: string }>;
  ReplyTo: Array<{ Address: string }> | null;
  Subject: string;
}

let counter = 0;

/** Every email whose subject carries this reference, once there are `count` of them. */
async function mailsWithReference(request: APIRequestContext, reference: string, count: number): Promise<MailSummary[]> {
  let found: MailSummary[] = [];
  await expect.poll(async () => {
    const res = await request.get(`${MAILPIT_URL}/api/v1/search`, { params: { query: `subject:"${reference}"` } });
    found = ((await res.json()) as { messages: MailSummary[] }).messages;
    return found.length;
  }, { timeout: 10_000 }).toBe(count);
  return found;
}

async function mailBody(request: APIRequestContext, id: string): Promise<{ Text: string; HTML: string }> {
  const text = (await (await request.get(`${MAILPIT_URL}/api/v1/message/${id}`)).json()) as { Text: string; HTML: string };
  return { ...text, Text: text.Text.replace(/\r\n/g, '\n') };
}

async function signUpFamily(page: Page) {
  const email = `e2e-support-${Date.now()}-${counter++}@example.com`;
  const childName = `Ava${Date.now() % 100000}`;
  await logout(page);
  const res = await page.request.post(`${API_URL}/auth/register/child`, {
    data: { parentName: 'Pat Parent', email, password: 'FamilyPass123!', childName, gradeLevel: '3', consent: true },
  });
  expect(res.status()).toBe(201);
  return { email, childName };
}

async function sendAndReadReference(page: Page): Promise<string> {
  await page.getByRole('button', { name: 'Send message' }).click();
  const status = page.getByRole('main').getByRole('status');
  await expect(status).toContainText('Your message was sent', { timeout: 15_000 });
  return /Reference (CM-[0-9A-F]{6})/.exec((await status.textContent()) ?? '')![1]!;
}

test.describe('Help & feedback', () => {
  test('a help request from a family account reaches the support inbox, and a copy reaches the parent', async ({ page, request }) => {
    const { email, childName } = await signUpFamily(page);
    const message = `My graph question shows <b>bold</b> tags & "quotes" (${Date.now()}).\nSecond line.`;

    await page.goto('/profile');
    await page.getByRole('link', { name: /Help & feedback/ }).click();
    await expect(page).toHaveURL(/\/help$/);
    await expect(page.getByRole('heading', { name: 'Help & feedback', level: 1 })).toBeVisible();
    await expect(page.getByRole('main')).toContainText(`We'll send a copy of your message to ${email}, and reply there.`);

    await page.getByRole('radio', { name: /Get help/ }).check();
    await page.getByLabel('Your message').fill(message);
    const reference = await sendAndReadReference(page);
    await expect(page.getByRole('main').getByRole('status')).toContainText(`We emailed a copy to ${email}.`);
    await expect(page.getByLabel('Your message')).toHaveValue('');

    const mails = await mailsWithReference(request, reference, 2);
    const toSupport = mails.find((m) => m.To[0]?.Address === SUPPORT_EMAIL)!;
    const copy = mails.find((m) => m.To[0]?.Address === email)!;

    expect(toSupport.Subject).toBe(`[CogniMesh help] ${reference} from ${childName}`);
    expect(toSupport.ReplyTo?.map((r) => r.Address)).toEqual([email]);
    const supportBody = await mailBody(request, toSupport.ID);
    expect(supportBody.Text).toContain(message);
    expect(supportBody.Text).toContain('Account: student, grade 3');
    expect(supportBody.HTML).toContain('&lt;b&gt;bold&lt;/b&gt; tags &amp; &quot;quotes&quot;');
    expect(supportBody.HTML).not.toContain('<b>bold</b>');

    expect(copy.Subject).toBe(`We got your message (${reference})`);
    const copyBody = await mailBody(request, copy.ID);
    expect(copyBody.Text).toContain(`It was sent from ${childName}'s CogniMesh account:`);
    expect(copyBody.Text).toContain(message);
  });

  test('feedback from a teacher-made login reaches the inbox with no reply address and no copy', async ({ page, request }) => {
    const student = await registerAndLoginStudent(page);
    await page.goto('/help');
    const main = page.getByRole('main');
    await expect(main).toContainText("This login doesn't have an email address, so we can't write back.");
    await expect(main.getByRole('link', { name: SUPPORT_EMAIL })).toHaveAttribute('href', `mailto:${SUPPORT_EMAIL}`);

    await expect(page.getByRole('radio', { name: /Share feedback/ })).toBeChecked();
    await page.getByLabel('Your message').fill(`I like the new picture graphs! (${Date.now()})`);
    const reference = await sendAndReadReference(page);
    await expect(main.getByRole('status')).not.toContainText('We emailed a copy');

    const [toSupport] = await mailsWithReference(request, reference, 1);
    expect(toSupport!.To.map((t) => t.Address)).toEqual([SUPPORT_EMAIL]);
    expect(toSupport!.Subject).toBe(`[CogniMesh feedback] ${reference} from ${student.displayName}`);
    expect(toSupport!.ReplyTo ?? []).toEqual([]);
    expect((await mailBody(request, toSupport!.ID)).Text).toContain('Reply to: No reply address');
  });

  test('a message under 10 characters is refused before anything is sent', async ({ page }) => {
    await registerAndLoginStudent(page);
    await page.goto('/help');
    let posted = false;
    page.on('request', (req) => { if (req.method() === 'POST' && req.url().includes('/support/messages')) posted = true; });

    await page.getByLabel('Your message').fill('   hi   ');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByRole('main').getByRole('alert')).toContainText('Please write at least 10 characters');
    await expect(page.getByLabel('Your message')).toBeFocused();
    await expect(page.getByLabel('Your message')).toHaveAttribute('aria-invalid', 'true');
    expect(posted).toBe(false);
  });

  for (const { status, code, says } of [
    { status: 503, code: 'EMAIL_UNAVAILABLE', says: "We couldn't send your message just now." },
    { status: 429, code: 'RATE_LIMITED', says: "You've sent several messages in the last hour." },
  ]) {
    test(`a ${status} keeps the message and offers the support address`, async ({ page }) => {
      await registerAndLoginStudent(page);
      await page.route('**/support/messages', (route) =>
        route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ code, message: 'stubbed' }) }));
      await page.goto('/help');
      await page.getByLabel('Your message').fill('This one will not go through.');
      await page.getByRole('button', { name: 'Send message' }).click();

      const alert = page.getByRole('main').getByRole('alert');
      await expect(alert).toContainText(says);
      await expect(alert.getByRole('link', { name: SUPPORT_EMAIL })).toHaveAttribute('href', `mailto:${SUPPORT_EMAIL}`);
      await expect(page.getByLabel('Your message')).toHaveValue('This one will not go through.');
    });
  }

  test('when email is not set up, the page shows only the support address', async ({ page }) => {
    await registerAndLoginStudent(page);
    await page.route('**/support/contact', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { available: false, replyTo: null } }) }));
    await page.goto('/help');
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: SUPPORT_EMAIL })).toHaveAttribute('href', `mailto:${SUPPORT_EMAIL}`);
    await expect(page.getByLabel('Your message')).toHaveCount(0);
  });
});
