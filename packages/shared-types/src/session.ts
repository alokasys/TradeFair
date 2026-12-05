import type { ISODateString, UUID } from './common.js';
import type { QuestionDTO } from './question.js';

// ─────────────────────────────────────────────
// Session — a single practice run for one skill
// ─────────────────────────────────────────────

export type SessionType = 'practice' | 'assignment' | 'diagnostic';
export type SessionStatus = 'active' | 'completed' | 'abandoned';

export interface Session {
  id: UUID;
  studentId: UUID;
  skillId: string;
  sessionType: SessionType;
  status: SessionStatus;
  startedAt: ISODateString;
  completedAt: ISODateString | null;
  questionsAnswered: number;
  correctCount: number;
  meshScoreStart: number;
  meshScoreEnd: number | null; // Null until session completes
  thetaStart: number;
  thetaEnd: number | null;
  assignmentId: UUID | null; // If sessionType === 'assignment'
}

// ─────────────────────────────────────────────
// API Request / Response shapes
// ─────────────────────────────────────────────

export interface StartSessionRequest {
  skillId: string;
  sessionType: SessionType;
  assignmentId?: UUID;
}

export interface StartSessionResponse {
  session: Session;
  firstQuestion: QuestionDTO;
  currentMeshScore: number;
  skillName: string;
}

export interface SubmitAnswerRequest {
  questionId: string;
  answer: string | string[];
  timeToAnswerMs: number;
  /** The student opened the question's hint before answering. */
  hintUsed?: boolean;
}

export interface SubmitAnswerResponse {
  isCorrect: boolean;
  explanation: {
    text: string;
    imageUrl?: string;
  };
  meshScore: number;
  meshScoreDelta: number; // Positive or negative
  xpEarned: number;
  badgesEarned: Badge[];
  nextQuestion: QuestionDTO | null; // Null signals session complete
  sessionComplete: boolean;
  finalStats?: SessionFinalStats; // Populated when sessionComplete === true
}

export interface SessionFinalStats {
  questionsAnswered: number;
  correctCount: number;
  accuracy: number; // 0.0–1.0
  durationMs: number;
  meshScoreChange: number;
  xpEarned: number;
}

// ─────────────────────────────────────────────
// Gamification types (referenced in session responses)
// ─────────────────────────────────────────────

export interface Badge {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  earnedAt: ISODateString;
}
