import crypto from 'node:crypto';

/**
 * Picture passwords for young students: two pictures in order, from 16.
 * 240 combinations is small, so security comes from the class login code
 * being required first, plus the escalating lockout below.
 */
export const PICTURES = [
  { id: 'dog', emoji: '🐶', label: 'dog' },
  { id: 'cat', emoji: '🐱', label: 'cat' },
  { id: 'fox', emoji: '🦊', label: 'fox' },
  { id: 'frog', emoji: '🐸', label: 'frog' },
  { id: 'monkey', emoji: '🐵', label: 'monkey' },
  { id: 'lion', emoji: '🦁', label: 'lion' },
  { id: 'panda', emoji: '🐼', label: 'panda' },
  { id: 'koala', emoji: '🐨', label: 'koala' },
  { id: 'pig', emoji: '🐷', label: 'pig' },
  { id: 'cow', emoji: '🐮', label: 'cow' },
  { id: 'rabbit', emoji: '🐰', label: 'rabbit' },
  { id: 'tiger', emoji: '🐯', label: 'tiger' },
  { id: 'bear', emoji: '🐻', label: 'bear' },
  { id: 'chick', emoji: '🐤', label: 'chick' },
  { id: 'penguin', emoji: '🐧', label: 'penguin' },
  { id: 'owl', emoji: '🦉', label: 'owl' },
] as const;

export type PictureId = (typeof PICTURES)[number]['id'];

const PICTURE_IDS = new Set<string>(PICTURES.map((p) => p.id));

export function isPictureId(value: string): value is PictureId {
  return PICTURE_IDS.has(value);
}

/** Two different pictures, chosen by a CSPRNG. */
export function generatePicturePassword(): [PictureId, PictureId] {
  const first = crypto.randomInt(PICTURES.length);
  let second = crypto.randomInt(PICTURES.length - 1);
  if (second >= first) second += 1;
  return [PICTURES[first]!.id, PICTURES[second]!.id];
}

/** What gets hashed: the ordered pair, e.g. "lion,frog". */
export function pictureSecret(pictures: readonly string[]): string {
  return pictures.join(',');
}

/**
 * Lockout policy, applied atomically in AuthRepository.claimPictureLoginAttempt:
 * every 5th attempt without a success locks for 15 min, then 30, 60, ...
 * capped at a day.
 */
export const LOCK_EVERY_N_FAILURES = 5;
export const BASE_LOCK_SECONDS = 15 * 60;
export const MAX_LOCK_SECONDS = 24 * 60 * 60;

/** Class login codes: 6 characters, no look-alikes (0/O, 1/I/l). */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateLoginCode(length = 6): string {
  return Array.from({ length }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('');
}

/** Kids and teachers type codes in any case, sometimes with spaces. */
export function normalizeLoginCode(code: string): string {
  return code.replace(/\s+/g, '').toUpperCase();
}
