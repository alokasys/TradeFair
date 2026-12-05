import { type Page, type Route } from '@playwright/test';
import { API_URL, BASE_URL } from './helpers';

/**
 * Stubs the two practice-session endpoints so a test gets an exact question
 * instead of whatever the adaptive engine picks. Everything else (auth, nav,
 * other API calls) stays real.
 */

export interface SubmittedAnswer {
  questionId: string;
  answer: string | string[];
  timeToAnswerMs: number;
  hintUsed: boolean;
}

const CORS = {
  'Access-Control-Allow-Origin': BASE_URL,
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

async function fulfillJson(route: Route, data: unknown) {
  if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
  return route.fulfill({ status: 200, headers: { ...CORS, 'Content-Type': 'application/json' }, json: { data } });
}

/** Stubs any GET API endpoint matching `pattern` with a fixed `data` payload. */
export async function stubApiGet(page: Page, pattern: string, data: unknown) {
  await page.route(pattern, (route) =>
    ['GET', 'OPTIONS'].includes(route.request().method()) ? fulfillJson(route, data) : route.continue()
  );
}

export async function stubSession(
  page: Page,
  options: {
    firstQuestion: unknown;
    skillName?: string;
    currentMeshScore?: number;
    answerResponse: (submitted: SubmittedAnswer) => unknown;
  }
): Promise<SubmittedAnswer[]> {
  const submitted: SubmittedAnswer[] = [];

  await page.route(`${API_URL}/sessions`, (route) => {
    if (!['POST', 'OPTIONS'].includes(route.request().method())) return route.continue();
    return fulfillJson(route, {
      session: { id: 'sess-stub', skillId: 'stub-skill', status: 'active' },
      firstQuestion: options.firstQuestion,
      currentMeshScore: options.currentMeshScore ?? 40,
      skillName: options.skillName ?? 'Stub skill',
    });
  });
  await page.route(`${API_URL}/sessions/sess-stub/answers`, (route) => {
    if (route.request().method() !== 'POST') return fulfillJson(route, null);
    const body = route.request().postDataJSON() as SubmittedAnswer;
    submitted.push(body);
    return fulfillJson(route, options.answerResponse(body));
  });

  return submitted;
}
