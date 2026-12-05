import { describe, expect, it } from 'vitest';

import {
  PICTURES,
  generateLoginCode,
  generatePicturePassword,
  isPictureId,
  normalizeLoginCode,
  pictureSecret,
} from './picture-password.js';

describe('picture passwords', () => {
  it('has 16 distinct pictures', () => {
    expect(new Set(PICTURES.map((p) => p.id)).size).toBe(16);
  });

  it('generates two different, known pictures', () => {
    for (let i = 0; i < 500; i++) {
      const [a, b] = generatePicturePassword();
      expect(isPictureId(a) && isPictureId(b)).toBe(true);
      expect(a).not.toBe(b);
    }
  });

  it('can produce every picture in both positions (no skew from the "skip the first" trick)', () => {
    const firsts = new Set<string>();
    const seconds = new Set<string>();
    for (let i = 0; i < 4000; i++) {
      const [a, b] = generatePicturePassword();
      firsts.add(a);
      seconds.add(b);
    }
    expect(firsts.size).toBe(16);
    expect(seconds.size).toBe(16);
  });

  it('hashes the ordered pair, so order matters', () => {
    expect(pictureSecret(['lion', 'frog'])).toBe('lion,frog');
    expect(pictureSecret(['frog', 'lion'])).not.toBe(pictureSecret(['lion', 'frog']));
  });

  it('rejects unknown picture ids', () => {
    expect(isPictureId('unicorn')).toBe(false);
    expect(isPictureId('lion')).toBe(true);
  });
});

describe('class login codes', () => {
  it('are 6 characters with no look-alikes (0/O, 1/I/L)', () => {
    for (let i = 0; i < 500; i++) expect(generateLoginCode()).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
  });

  it('are compared case- and space-insensitively', () => {
    expect(normalizeLoginCode(' 4em 8mz ')).toBe('4EM8MZ');
  });
});
