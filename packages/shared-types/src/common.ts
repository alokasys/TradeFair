/**
 * Common utility types used across the platform.
 * Keep this file minimal — only types that have no better home.
 */

export type UUID = string;
export type ISODateString = string; // ISO 8601 format: "2026-04-07T10:00:00Z"
export type GradeLevel = 'PK' | 'K' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8';
export type Subject = 'math' | 'ela' | 'science' | 'social_studies';

/** A page of results from a list endpoint. */
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

/** Standard API error shape returned by all services. */
export interface ApiError {
  code: string; // Machine-readable: "STUDENT_NOT_FOUND", "INVALID_TOKEN"
  message: string; // Human-readable, safe to display
  details?: Record<string, unknown>;
  requestId?: string;
}

/** Standard API success envelope. */
export interface ApiResponse<T> {
  data: T;
  requestId: string;
}
