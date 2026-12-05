/**
 * Types for the Adaptive Engine service contract.
 * The adaptive engine is a Python/FastAPI service but these types
 * define the HTTP contract consumed by session-service (TypeScript).
 */

// ─────────────────────────────────────────────
// IRT (Item Response Theory) types
// ─────────────────────────────────────────────

export interface IrtParameters {
  a: number; // Discrimination
  b: number; // Difficulty (logit scale)
  c: number; // Guessing factor
}

/**
 * A single student response record used by the engine
 * to update ability estimates.
 */
export interface ResponseRecord {
  questionId: string;
  isCorrect: boolean;
  timeToAnswerMs: number;
  irtParams: IrtParameters;
}

// ─────────────────────────────────────────────
// Engine API contracts
// ─────────────────────────────────────────────

/** POST /estimate — Update theta after a new response */
export interface EstimateRequest {
  skillId: string;
  currentTheta: number;
  priorResponses: ResponseRecord[]; // All responses in the current session
  latestResponse: ResponseRecord;
}

export interface EstimateResponse {
  updatedTheta: number;
  thetaStandardError: number; // Confidence interval indicator
  updatedMeshScore: number;
  meshScoreDelta: number;
}

/** POST /next-question — Select the best next question */
export interface NextQuestionRequest {
  skillId: string;
  currentTheta: number;
  answeredQuestionIds: string[]; // Exclude already-seen questions
  sessionType: 'practice' | 'assignment' | 'diagnostic';
  candidateQuestions: Array<{
    id: string;
    irt: IrtParameters;
    difficultyTier: 'easy' | 'medium' | 'hard';
    calibrationStatus: 'uncalibrated' | 'calibrating' | 'calibrated';
  }>;
}

export interface NextQuestionResponse {
  questionId: string;
  expectedInformation: number; // Fisher Information at current theta
  selectionReason: 'max_information' | 'tier_fallback' | 'calibration_probe';
}

/** POST /mesh-score — Compute MeshScore from theta */
export interface MeshScoreRequest {
  theta: number;
  currentMeshScore: number;
  isCorrect: boolean;
  difficultyB: number;
  timeToAnswerMs: number;
  consecutiveCorrect: number;
}

export interface MeshScoreResponse {
  newMeshScore: number;
  delta: number;
  isNewMastery: boolean; // True when score first crosses 100
}
