/**
 * Pre-K (v1.55.0): a parent signs up a Pre-K child, who gets Pre-K Math on
 * the free tier; every Pre-K skill serves picture questions with no A–D
 * letters, answered here from the screen alone and graded correct; and each
 * question reads itself aloud without its pictures or choices.
 */
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';
import { API_URL, registerAndLoginStudent } from './helpers';

const SKILLS = [
  'math-PK-count',
  'math-PK-numbers',
  'math-PK-more-fewer',
  'math-PK-shapes',
  'math-PK-patterns',
  'math-PK-sizes',
  'ela-PK-letters',
  'ela-PK-sounds',
  'ela-PK-rhymes',
  'science-PK-animals',
  'social_studies-PK-feelings',
];

// Judges from the screen alone, with tables written here, not the generator's.
const pictures = (text: string) => text.match(/\p{Extended_Pictographic}/gu) ?? [];
const first = (text: string) => pictures(text)[0];
const SHAPES: Record<string, string> = { circle: '🔵', square: '🟥', triangle: '🔺', star: '⭐', heart: '❤', diamond: '🔷' };
const CORNERS: Record<string, number> = { '🔺': 3, '🟥': 4, '🔵': 0 };
const SIZE_CM: Record<string, number> = { '🐜': 0.5, '🐞': 0.8, '🫐': 1.2, '🐭': 8, '🍎': 8, '🐣': 7, '🐱': 45, '🐰': 40, '🎒': 40, '🐴': 240, '🐄': 250, '🐘': 600, '🏠': 1000, '🚌': 1200 };
const RHYME: Record<string, string> = {
  cat: 'at', hat: 'at', bat: 'at', dog: 'og', frog: 'og', log: 'og', bee: 'ee', tree: 'ee', star: 'ar', car: 'ar', cake: 'ake', snake: 'ake',
  bear: 'air', pear: 'air', chair: 'air', moon: 'oon', spoon: 'oon', balloon: 'oon', mouse: 'ouse', house: 'ouse', goat: 'oat', boat: 'oat',
  coat: 'oat', fox: 'ocks', box: 'ocks', socks: 'ocks', fish: 'ish', dish: 'ish', clock: 'ock', rock: 'ock',
};
const SAYS: Record<string, string> = { moo: '🐄', woof: '🐶', meow: '🐱', oink: '🐷', quack: '🦆', baa: '🐑', neigh: '🐴', roar: '🦁', ribbit: '🐸', hoot: '🦉', buzz: '🐝', hiss: '🐍' };
const FACES: Record<string, string> = { happy: '😀', sad: '😢', angry: '😠', sleepy: '😴', surprised: '😮', scared: '😨', silly: '😜' };
const STORY: Record<string, string> = {
  'You get a present.': 'happy', 'Your ice cream falls on the floor.': 'sad', 'It is late and you need to go to bed.': 'sleepy',
  'A friend takes your toy and will not give it back.': 'angry', 'A big dog barks at you.': 'scared', 'You play with your best friend.': 'happy',
  'You make a funny face in the mirror.': 'silly', 'Your friend moves far away.': 'sad', 'You hear a loud bang.': 'surprised', 'You stay up very late at a party.': 'sleepy',
};
const sound = (w: string) => (w[0] === 'c' ? 'k' : w[0]);

function right(prompt: string, choices: string[]): string[] {
  let m: RegExpExecArray | null;
  const pick = (ok: (t: string) => boolean) => choices.filter(ok);
  if ((m = /^How many corners\? (.+)$/.exec(prompt))) return pick((t) => Number(t) === CORNERS[first(m![1]!)!]);
  if ((m = /^How many \w+\? (.+)$/.exec(prompt))) return pick((t) => Number(t) === pictures(m![1]!).length);
  if ((m = /^Which group has (\d+) /.exec(prompt))) return pick((t) => pictures(t).length === Number(m![1]));
  if ((m = /^Which has the (most|fewest)\? (.+)$/.exec(prompt))) {
    const groups = m[2]!.split(' · ').map((g) => ({ e: first(g), n: pictures(g).length }));
    const want = m[1] === 'most' ? Math.max(...groups.map((g) => g.n)) : Math.min(...groups.map((g) => g.n));
    return pick((t) => first(t) === groups.find((g) => g.n === want)!.e);
  }
  if ((m = /^Which one is an? (\w+)\?$/.exec(prompt))) return pick((t) => first(t) === SHAPES[m![1]!]);
  if ((m = /^What comes next\? (.+)$/.exec(prompt))) {
    const row = pictures(m[1]!.replace('❓', ''));
    const period = Array.from({ length: row.length - 1 }, (_, p) => p + 1).find((p) => row.every((x, i) => x === row[i % p]))!;
    return pick((t) => first(t) === row[row.length % period]);
  }
  if ((m = /^Which one is the (biggest|smallest)\?$/.exec(prompt))) {
    const sizes = choices.map((t) => SIZE_CM[first(t)!]!);
    const want = m[1] === 'biggest' ? Math.max(...sizes) : Math.min(...sizes);
    return pick((t) => SIZE_CM[first(t)!] === want);
  }
  if ((m = /^Find the number (\d+)\.$/.exec(prompt))) return pick((t) => t === m![1]);
  if ((m = /^Find the (?:big|small) letter (\w)\.$/.exec(prompt))) return pick((t) => t === m![1]);
  if ((m = /same sound as (\w+)\?/.exec(prompt))) return pick((t) => t.split(' ')[1] !== m![1] && sound(t.split(' ')[1]!) === sound(m![1]!));
  if ((m = /rhymes with (\w+)\?/.exec(prompt))) return pick((t) => t.split(' ')[1] !== m![1] && RHYME[t.split(' ')[1]!] === RHYME[m![1]!]);
  if ((m = /^Which animal says "(\w+)"\?$/.exec(prompt))) return pick((t) => first(t) === SAYS[m![1]!]);
  if (prompt === 'Which one can fly?') return pick((t) => ['🐦', '🦋', '🦉', '🐝', '🦅'].includes(first(t)!));
  if (prompt === 'Which one lives in water?') return pick((t) => ['🐟', '🐙', '🐳', '🦈', '🐬'].includes(first(t)!));
  if ((m = /^Which face looks (\w+)\?$/.exec(prompt))) return pick((t) => first(t) === FACES[m![1]!]);
  if ((m = /^(.+\.) How might you feel\?$/.exec(prompt))) return pick((t) => first(t) === FACES[STORY[m![1]!]!]);
  throw new Error(`Unexpected Pre-K prompt: ${prompt}`);
}

// Records what the page would say instead of saying it. Patched on the
// prototype: a property set on window.speechSynthesis itself can be lost when
// the browser hands out a fresh wrapper object.
async function recordSpeech(page: Page) {
  await page.addInitScript(() => {
    const said: string[] = [];
    (window as unknown as { said: string[] }).said = said;
    SpeechSynthesis.prototype.speak = function (u: SpeechSynthesisUtterance) {
      said.push(u.text);
    };
  });
}

test.describe('Pre-K', () => {
  test('a parent signs up a Pre-K child, who gets Pre-K Math for free', async ({ page }) => {
    await page.goto('/register/student');
    await page.getByLabel('First name or nickname').fill('Pip');
    await page.getByLabel('Grade', { exact: true }).selectOption('PK');
    await page.getByLabel('Your name').fill('Pat Parent');
    await page.getByLabel('Your email').fill(`e2e-prek-${Date.now()}@example.com`);
    await page.getByLabel('Password', { exact: true }).fill('FamilyPass123!');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /sign up|create/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });

    await page.goto('/subjects');
    await expect(page.getByText('🎓 Pre-K')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Count with me')).toBeVisible();
    // The free tier is Math at the child's own grade, and nothing else.
    const me = (await (await page.request.get(`${API_URL}/auth/me`)).json()) as { data: { studentId: string } };
    const tree = (grade: string) => page.request.get(`${API_URL}/curriculum/tree/${me.data.studentId}?subject=math&gradeLevel=${grade}`);
    expect((await tree('PK')).status()).toBe(200);
    expect((await tree('2')).status()).toBe(403);
  });

  for (const skillId of SKILLS) {
    test(`${skillId}: picture choices, no A–D, read aloud, graded correct`, async ({ page }) => {
      // Three questions, each with the 3-second "Correct!" card, after sign-up.
      test.setTimeout(60_000);
      await recordSpeech(page);
      await registerAndLoginStudent(page, 'PK');
      await page.goto(`/session?id=${skillId}`);
      const h2 = page.locator('.s-card h2');
      await expect(h2).toBeVisible({ timeout: 10_000 });
      // The words are in the heading; any pictures sit on their own rows below it.
      const readPrompt = async () => {
        const words = (await h2.innerText()).trim();
        const rows = await page.getByTestId('prompt-pictures').locator('p').allInnerTexts();
        return rows.length ? `${words} ${rows.join(' · ')}` : words;
      };
      for (let i = 0; i < 3; i++) {
        const prompt = await readPrompt();
        const tiles = page.getByRole('group', { name: 'Answer choices' }).getByRole('button');
        const choices = await tiles.locator('span.text-student-text').allInnerTexts();
        // No A–D letters on Pre-K tiles.
        await expect(tiles.locator('span.text-student-muted')).toHaveCount(0);
        // The question read itself, without its pictures or choices.
        await expect.poll(() => page.evaluate(() => (window as unknown as { said: string[] }).said.at(-1) ?? '')).toBe(
          prompt.replace(/\p{Extended_Pictographic}️?|❓/gu, '').replace(/\s*·\s*/g, ' ').replace(/\s+/g, ' ').trim()
        );
        const answer = right(prompt, choices);
        expect(answer, prompt).toHaveLength(1);
        await tiles.filter({ has: page.getByText(answer[0]!, { exact: true }) }).click();
        const graded = page.waitForResponse((r) => /\/sessions\/[^/]+\/answers$/.test(r.url()) && r.request().method() === 'POST');
        await page.getByRole('button', { name: /submit answer/i }).click();
        expect(((await (await graded).json()) as { data: { isCorrect: boolean } }).data.isCorrect, prompt).toBe(true);
        const done = page.getByText('Correct!', { exact: true });
        await expect(done).toBeVisible();
        await done.waitFor({ state: 'hidden', timeout: 5_000 });
        const before = `${prompt}|${choices.join('|')}`;
        await expect.poll(async () => `${await readPrompt()}|${(await tiles.locator('span.text-student-text').allInnerTexts()).join('|')}`).not.toBe(before);
      }
    });
  }

  test('a Pre-K question passes axe', async ({ page }) => {
    await registerAndLoginStudent(page, 'PK');
    await page.goto('/session?id=math-PK-count');
    await page.locator('.answer-tile').first().waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1200);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'section508']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
});
