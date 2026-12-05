import type { GradeLevel, ISODateString, UUID } from './common.js';

export type UserRole = 'student' | 'parent' | 'teacher' | 'admin';

export interface User {
  id: UUID;
  email: string;
  role: UserRole;
  createdAt: ISODateString;
  deletedAt: ISODateString | null; // Soft delete — required for FERPA audit trail
}

// ─────────────────────────────────────────────
// Student
// ─────────────────────────────────────────────

export interface Student {
  id: UUID;
  userId: UUID;
  displayName: string; // First name or chosen nickname — no last name stored
  gradeLevel: GradeLevel;
  parentId: UUID | null; // Null when school-roster provisioned (COPPA school-official exception)
  schoolId: UUID | null;
  avatarId: string; // References a static avatar asset key
  xpTotal: number;
  isPremium: boolean; // Unlocks all subjects/grades, not just the free Math track
  createdAt: ISODateString;
}

export interface StudentProfile extends Student {
  meshPet: MeshPet;
  streakDays: number;
  lastActiveAt: ISODateString | null;
}

export interface MeshPet {
  name: string;
  level: number; // 1–50
  mood: 'happy' | 'neutral' | 'sad'; // Driven by recent activity
  accessoryIds: string[];
}

// ─────────────────────────────────────────────
// Parent
// ─────────────────────────────────────────────

export interface Parent {
  id: UUID;
  userId: UUID;
  coppaConsentDate: ISODateString;
  notificationPrefs: ParentNotificationPrefs;
}

export interface ParentNotificationPrefs {
  weeklyDigestEnabled: boolean;
  streakReminderEnabled: boolean;
  badgeEarnedEnabled: boolean;
  emailAddress: string; // May differ from login email
}

// ─────────────────────────────────────────────
// Teacher
// ─────────────────────────────────────────────

export interface Teacher {
  id: UUID;
  userId: UUID;
  schoolId: UUID;
  displayName: string;
  licenseId: UUID | null;
}

// ─────────────────────────────────────────────
// Auth payloads
// ─────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string; // JWT, 15-min expiry
  expiresIn: number; // Seconds until access token expires
  // Refresh token is set as httpOnly cookie — never in response body
}

export interface JwtPayload {
  sub: UUID; // User ID
  email?: string; // Included since v2 tokens; optional for backward compat with issued tokens
  role: UserRole;
  studentId?: UUID; // Populated when role === 'student'
  isPremium?: boolean; // Populated when role === 'student'
  gradeLevel?: string; // Populated when role === 'student'
  schoolId?: UUID;
  iat: number;
  exp: number;
}
