// Auth helpers. The access token lives in an httpOnly cookie AND gets
// returned in the login/register/demo response body, stored here in
// sessionStorage and sent as `Authorization: Bearer <token>` on every
// API call (see api.ts's apiFetch). The cookie alone isn't reliable in
// production: the frontend (Firebase Hosting) and API (Cloud Run) are on
// different registrable domains, and Safari's Intelligent Tracking
// Prevention blocks cross-site cookies outright, regardless of
// SameSite/Secure — no cookie attribute fixes that, so the Bearer header
// is the mechanism that actually has to work everywhere. sessionStorage
// (not localStorage) so it doesn't outlive the tab or persist indefinitely.

const ACCESS_TOKEN_KEY = 'mindmesh_access_token';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAccessToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
  } catch {
    // Private-browsing storage restrictions etc. — the httpOnly cookie
    // still works wherever cross-site cookies aren't blocked.
  }
}

export function clearAccessToken(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    // Ignore — nothing to clean up if storage was never writable.
  }
}

const DISPLAY_NAME_KEY = 'mindmesh_display_name';
// Short-lived, JS-readable cookie holding just the email + role of a
// session that expired from inactivity — lets the login page prefill the
// email and preselect the right role tab, so the user only has to retype
// their password. Deliberately email/role only: a password is a
// credential and must never be persisted client-side (cookie,
// localStorage, or otherwise), even briefly and even for convenience.
// Also deliberately NOT set on a manual "Sign out" click — only on an
// involuntary, TTL-expiry sign-out (see handleSessionExpired below).
const LAST_LOGIN_COOKIE = 'mindmesh_last_login';

export function getDisplayName(): string {
  if (typeof window === 'undefined') return 'Explorer';
  return localStorage.getItem(DISPLAY_NAME_KEY) ?? 'Explorer';
}

export function setDisplayName(name: string): void {
  try {
    localStorage.setItem(DISPLAY_NAME_KEY, name);
  } catch {
    // Blocked storage: the greeting falls back, but sign-in must not fail over it.
  }
}

export function clearAuth(): void {
  localStorage.removeItem(DISPLAY_NAME_KEY);
  clearAccessToken();
  // httpOnly cookies are cleared by the server on POST /auth/logout
  // Clear the JS-readable flag cookie
  if (typeof document !== 'undefined') {
    document.cookie = 'logged_in=; path=/; max-age=0';
  }
}

/**
 * Get studentId from the /auth/me response (cached briefly).
 * Since we can't decode the httpOnly JWT, we must call the API.
 */
type Me = { sub: string; email?: string; role: string; studentId?: string; isPremium?: boolean; gradeLevel?: string; displayName?: string | null };

let cachedMe: Me | null = null;
// SideNav, BottomNav and the page all ask on mount; share one request.
let inflightMe: Promise<Me | null> | null = null;

/**
 * The signed-in user, or null once the API has answered 401. A request
 * that fails (offline, a 5xx, a 429) isn't an answer: it's retried with
 * backoff while every caller waits. WebKit cancels a page's pending
 * requests the moment a reload starts, and counting that as "signed out"
 * bounced iPhone and iPad users from /session to /login.
 */
export async function getMe(): Promise<Me | null> {
  if (cachedMe) return cachedMe;
  inflightMe ??= untilAnswered().finally(() => { inflightMe = null; });
  return inflightMe;
}

async function untilAnswered(): Promise<Me | null> {
  for (let delay = 1_000; ; delay = Math.min(delay * 2, 10_000)) {
    const me = await fetchMe();
    if (me !== 'unreachable') return me;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

/** True only when the API says this session is over (401), never on a failed request. */
export async function sessionHasEnded(): Promise<boolean> {
  return (await fetchMe()) === null;
}

async function fetchMe(): Promise<Me | null | 'unreachable'> {
  // A connection left half-open by a Wi-Fi change can hang with no error.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const token = getAccessToken();
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1'}/auth/me`,
      {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: controller.signal,
      }
    );
    // cachedMe stays: handleSessionExpired() reads its email for the
    // login page's prefill, then clears it.
    if (res.status === 401) return null;
    if (!res.ok) return 'unreachable';
    const data = await res.json() as { data: Me };
    cachedMe = data.data;
    // The saved name is the server's; the local copy is only for first paint.
    if (cachedMe.displayName) setDisplayName(cachedMe.displayName);
    return cachedMe;
  } catch {
    return 'unreachable';
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * True once a successful /auth/me response has actually populated
 * cachedMe — i.e. real, positive evidence this tab was authenticated at
 * some point, not just "no 401 has happened yet". SideNav/TopNav (true
 * children of AuthGuard in the component tree) are what populate this;
 * a page component's OWN effects run the moment the route renders it,
 * regardless of what AuthGuard nested inside its JSX decides to show —
 * so a 401 from one of those alone isn't proof of a real expired
 * session, only that this specific call wasn't authenticated. Used to
 * gate handleSessionExpired() so a plain "never logged in" 401 doesn't
 * get misreported as "your session expired."
 */
export function hadValidSession(): boolean {
  return cachedMe !== null;
}

export function getStudentId(): string | null {
  return cachedMe?.studentId ?? null;
}

/**
 * admin/teacher accounts have no studentId of their own — this lets them
 * view a specific student's data via ?studentId=<id> in the URL.
 */
export function getStudentIdOverride(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('studentId');
}

export function getRole(): string | null {
  return cachedMe?.role ?? null;
}

export function clearMeCache(): void {
  cachedMe = null;
}

/**
 * Reads and immediately consumes (clears) the retained email/role from an
 * earlier TTL-expiry sign-out, if any. Single-use: this hanging around
 * after the user finally does log back in would be a stale-data smell,
 * not a feature.
 */
export function consumeLastLogin(): { email: string; role: string } | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${LAST_LOGIN_COOKIE}=`));
  if (!match) return null;
  document.cookie = `${LAST_LOGIN_COOKIE}=; path=/; max-age=0`;
  try {
    const parsed = JSON.parse(decodeURIComponent(match.slice(LAST_LOGIN_COOKIE.length + 1))) as {
      email?: string;
      role?: string;
    };
    if (!parsed.email || !parsed.role) return null;
    return { email: parsed.email, role: parsed.role };
  } catch {
    return null;
  }
}

let sessionExpiredHandled = false;

/**
 * Call this the moment the current session is found to be dead — either
 * the `logged_in` cookie has expired (its maxAge mirrors the access
 * token's own TTL, so the browser clears it right on schedule) or an API
 * call came back 401. Guarded against firing more than once: several
 * call sites can all notice the same dead session within moments of each
 * other (a periodic check in AuthGuard, a 401 from an in-flight request),
 * and only the first should actually clear state and redirect.
 */
export function handleSessionExpired(): boolean {
  if (sessionExpiredHandled) return false;
  sessionExpiredHandled = true;

  const email = cachedMe?.email;
  const role = cachedMe?.role;
  if (email && role && typeof document !== 'undefined') {
    // 5 minutes — long enough to reach the login page and glance at it,
    // short enough that it isn't sitting around as a lingering trace of
    // who was using this browser.
    const value = encodeURIComponent(JSON.stringify({ email, role }));
    document.cookie = `${LAST_LOGIN_COOKIE}=${value}; path=/; max-age=300`;
  }

  clearAuth();
  clearMeCache();
  return true;
}

// Legacy compat — some code still calls these
export function saveToken(_token: string): void { /* no-op: tokens are in httpOnly cookies now */ }
export function getToken(): string | null { return null; /* tokens are in httpOnly cookies */ }
export function clearToken(): void { clearAuth(); }
