import { clearAccessToken, clearMeCache, getAccessToken, hadValidSession, handleSessionExpired } from './auth';
import type { Figure } from '@/lib/figures';
import type { Passage } from '@/lib/passages';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

// Paths where a 401 means "wrong credentials", not "your existing session
// died" — must not trigger the session-expired redirect.
const AUTH_ENTRY_PATHS = ['/auth/login', '/auth/register/', '/auth/demo', '/auth/google', '/auth/class-login'];

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
  }
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include', // send httpOnly cookies (works wherever cross-site cookies aren't blocked)
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { code?: string; message?: string } | null;
    // hadValidSession() guards against a false "session expired" report:
    // some page components call an apiFetch-backed endpoint from their own
    // effect regardless of AuthGuard (a page's hooks run the moment its
    // route renders it, independent of what AuthGuard nested in its JSX
    // ends up showing), so a plain "never logged in at all" visit can
    // 401 here too — that's not an expired session, just an
    // unauthenticated one, and AuthGuard's own check already redirects it
    // without the misleading "expired" framing.
    if (res.status === 401 && hadValidSession() && !AUTH_ENTRY_PATHS.some((p) => path.startsWith(p))) {
      // The access token died mid-use (expired, or the account's tokens
      // were revoked) — every other page that calls apiFetch was showing
      // whatever raw error message the API happened to return (e.g.
      // "Missing authentication token"), which reads like an app bug
      // rather than what it actually is. Redirect through the same
      // handled path AuthGuard's own expiry check uses instead.
      if (handleSessionExpired()) {
        window.location.href = '/login?expired=1';
      }
    }
    throw new ApiError(body?.message ?? `Request failed (${res.status})`, res.status, body?.code);
  }
  if (res.status === 204) return undefined as T;
  const json = await res.json();
  return json.data as T;
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      apiFetch<{ expiresIn: number; accessToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    register: (body: { email: string; password: string; displayName: string }) =>
      apiFetch<{ expiresIn: number; accessToken: string }>('/auth/register/teacher', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    registerChild: (body: {
      parentName: string;
      email: string;
      password: string;
      childName: string;
      gradeLevel: string;
      consent: true;
    }) =>
      apiFetch<{ expiresIn: number; accessToken: string }>('/auth/register/child', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    demo: () =>
      apiFetch<{ expiresIn: number; accessToken: string }>('/auth/demo', { method: 'POST' }),
    classLoginRoster: (code: string) =>
      apiFetch<ClassLoginRoster>('/auth/class-login/roster', { method: 'POST', body: JSON.stringify({ code }) }),
    classLogin: (code: string, studentId: string, pictures: string[]) =>
      apiFetch<{ expiresIn: number; accessToken: string }>('/auth/class-login', {
        method: 'POST',
        body: JSON.stringify({ code, studentId, pictures }),
      }),
    me: () =>
      apiFetch<{ sub: string; email?: string; role: string; studentId?: string; iat: number; exp: number; displayName?: string | null }>('/auth/me'),
    updateDisplayName: (displayName: string) =>
      apiFetch<{ sub: string; role: string; studentId?: string }>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ displayName }),
      }),
    logout: async () => {
      await fetch(`${API_BASE}/auth/logout`, { method: 'POST', credentials: 'include' }).catch(() => {});
      // Clear cached identity so the next login gets a fresh /auth/me response
      clearMeCache();
      clearAccessToken();
      // Clear the JS-readable login flag cookie
      if (typeof document !== 'undefined') {
        document.cookie = 'logged_in=; path=/; max-age=0';
      }
      localStorage.removeItem('mindmesh_display_name');
    },
  },
  curriculum: {
    skillTree: (studentId: string, subject: string, gradeLevel: string) =>
      apiFetch<{ nodes: SkillNode[] }>(`/curriculum/tree/${studentId}?subject=${subject}&gradeLevel=${gradeLevel}`),
    recommendations: (studentId: string, subject: string, gradeLevel: string) =>
      apiFetch<Recommendation[]>(`/curriculum/recommendations/${studentId}?subject=${subject}&gradeLevel=${gradeLevel}`),
  },
  sessions: {
    start: (skillId: string, sessionType = 'practice') =>
      apiFetch<StartSessionResponse>('/sessions', {
        method: 'POST',
        body: JSON.stringify({ skillId, sessionType }),
      }),
    submitAnswer: (sessionId: string, questionId: string, answer: string | string[], timeToAnswerMs: number, hintUsed: boolean) =>
      apiFetch<SubmitAnswerResponse>(`/sessions/${sessionId}/answers`, {
        method: 'POST',
        body: JSON.stringify({ questionId, answer, timeToAnswerMs, hintUsed }),
      }),
  },
  gamification: {
    badges: () => apiFetch<Array<{ id: string; name: string; description: string; iconUrl: string; triggerType: string; triggerValue: number | null }>>('/gamification/badges'),
    earnedBadges: (studentId: string) =>
      apiFetch<Array<{ id: string; name: string; description: string; iconUrl: string; earnedAt: string }>>(`/gamification/students/${studentId}/badges`),
    stats: (studentId: string) =>
      apiFetch<{ xpTotal: number; skillsMastered: number; sessionsCompleted: number; streakDays: number }>(`/gamification/students/${studentId}/stats`),
    leaderboard: (limit = 20) =>
      apiFetch<Array<{ studentId: string; displayName: string; xpTotal: number; skillsMastered: number }>>(`/gamification/leaderboard?limit=${limit}`),
  },
  support: {
    contact: () => apiFetch<{ available: boolean; replyTo: string | null }>('/support/contact'),
    send: (kind: 'feedback' | 'help', message: string) =>
      apiFetch<{ reference: string; copySentTo: string | null }>('/support/messages', {
        method: 'POST',
        body: JSON.stringify({ kind, message }),
      }),
  },
  books: {
    progress: () => apiFetch<BookProgress[]>('/books/progress'),
    // keepalive lets the last save finish while the page is closing.
    saveProgress: (bookId: string, place: { chapter: number; block: number; percent: number; finished: boolean }, keepalive = false) =>
      apiFetch<BookProgress>(`/books/${bookId}/progress`, { method: 'PUT', body: JSON.stringify(place), keepalive }),
  },
  classrooms: {
    list: () => apiFetch<Classroom[]>('/classrooms'),
    create: (body: { name: string; gradeLevel: string }) =>
      apiFetch<Classroom>('/classrooms', { method: 'POST', body: JSON.stringify(body) }),
    roster: (classroomId: string) =>
      apiFetch<RosterStudent[]>(`/classrooms/${classroomId}/students`),
    progress: (classroomId: string) =>
      apiFetch<ClassroomProgress>(`/classrooms/${classroomId}/progress`),
    rotateLoginCode: (classroomId: string) =>
      apiFetch<{ loginCode: string }>(`/classrooms/${classroomId}/login-code`, { method: 'PUT' }),
    disableLoginCode: (classroomId: string) =>
      apiFetch<void>(`/classrooms/${classroomId}/login-code`, { method: 'DELETE' }),
    resetPicturePassword: (classroomId: string, studentId: string) =>
      apiFetch<{ studentId: string; pictures: Picture[] }>(
        `/classrooms/${classroomId}/students/${studentId}/picture-password`,
        { method: 'POST' }
      ),
    resetStudentPassword: (classroomId: string, studentId: string) =>
      apiFetch<StudentLogin>(`/classrooms/${classroomId}/students/${studentId}/password`, { method: 'POST' }),
    provisionStudent: (classroomId: string, displayName: string) =>
      apiFetch<ProvisionedStudent>(`/classrooms/${classroomId}/students`, {
        method: 'POST',
        body: JSON.stringify({ displayName }),
      }),
  },
};

export interface BookProgress {
  bookId: string;
  chapter: number;
  block: number;
  percent: number;
  startedAt: string;
  updatedAt: string;
  finishedAt: string | null;
}

export interface SkillNode {
  skill: { id: string; name: string; description: string };
  mastery: { meshScore: number; totalAttempts: number; totalCorrect: number; lastPracticedAt: string | null; masteredAt: string | null } | null;
  isUnlocked: boolean;
  prerequisites: string[];
}

export interface StartSessionResponse {
  session: { id: string; skillId: string; status: string };
  firstQuestion: Question;
  currentMeshScore: number;
  skillName: string;
}

export interface Question {
  id: string;
  subject: string;
  gradeLevel: string;
  questionType: string;
  prompt: { text: string; figure?: Figure };
  options?: Array<{ id: string; content: { text: string } }>;
  items?: Array<{ id: string; content: { text: string } }>;
  leftItems?: Array<{ id: string; content: { text: string } }>;
  rightItems?: Array<{ id: string; content: { text: string } }>;
  hint?: { text: string };
  passage?: Passage;
  /** 1-based position among the passage's questions. */
  passageOrder?: number;
  irt: { a: number; b: number; c: number };
  difficultyTier: string;
}

export interface Recommendation {
  skillId: string;
  skillName: string;
  meshScore: number;
  reason: string;
}

export interface SubmitAnswerResponse {
  isCorrect: boolean;
  explanation: { text: string };
  meshScore: number;
  meshScoreDelta: number;
  xpEarned: number;
  badgesEarned: string[];
  nextQuestion: Question | null;
  sessionComplete: boolean;
  finalStats?: {
    questionsAnswered: number;
    correctCount: number;
    accuracy: number;
    durationMs: number;
    meshScoreChange: number;
    xpEarned: number;
  };
}

export interface Classroom {
  id: string;
  teacherId: string;
  schoolId: string | null;
  name: string;
  gradeLevel: string;
  joinCode: string;
  isActive: boolean;
  createdAt: string;
  /** Present for the owning teacher only; null when picture sign-in is off. */
  loginCode?: string | null;
}

export interface RosterStudent {
  studentId: string;
  displayName: string;
  xpTotal: number;
  enrolledAt: string;
  hasPicturePassword?: boolean;
  /** This class's teacher made the login, so may reset its password and pictures. */
  canManageLogin?: boolean;
}

export interface Picture {
  id: string;
  emoji: string;
  label: string;
}

export interface ClassLoginRoster {
  classroomName: string;
  students: Array<{ studentId: string; displayName: string; avatarId: string }>;
  pictures: Picture[];
}

export type AttentionReason = 'not_started' | 'struggling' | 'inactive';

export interface StudentProgress {
  studentId: string;
  displayName: string;
  xpTotal: number;
  skillsPracticed: number;
  skillsMastered: number;
  accuracy: number | null;
  lastActiveAt: string | null;
  attention: AttentionReason | null;
}

export interface ClassroomProgress {
  classroomId: string;
  summary: { students: number; activeThisWeek: number; accuracy: number | null; skillsMastered: number };
  students: StudentProgress[];
}

export interface StudentLogin {
  studentId: string;
  loginEmail: string;
  temporaryPassword: string;
  displayName: string;
}

export interface ProvisionedStudent extends StudentLogin {
  gradeLevel: string;
}

// Named convenience exports
export const auth = api.auth;
export const curriculum = api.curriculum;
export const sessions = api.sessions;
export const gamification = api.gamification;
export const classrooms = api.classrooms;
