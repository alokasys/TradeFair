import pino from 'pino';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/env.js', () => ({ env: { NODE_ENV: 'production' } }));

import { loggerOptions } from './logger.js';

function capture() {
  const lines: Record<string, unknown>[] = [];
  const log = pino(loggerOptions, { write: (s: string) => void lines.push(JSON.parse(s)) });
  return { log, lines };
}

describe('logger output for Cloud Logging', () => {
  it('maps pino levels to Cloud Logging severities', () => {
    const { log, lines } = capture();
    log.info('hello');
    log.warn('careful');
    log.error('broken');
    expect(lines.map((l) => l['severity'])).toEqual(['INFO', 'WARNING', 'ERROR']);
    expect(lines.map((l) => l['level'])).toEqual([30, 40, 50]);
  });

  it('puts an error-level stack trace at the top level for Error Reporting', () => {
    const { log, lines } = capture();
    log.error({ err: new Error('boom'), requestId: 'r1' }, 'Unhandled error');
    expect(lines[0]!['stack_trace']).toMatch(/^Error: boom\n\s+at /);
    expect(lines[0]!['requestId']).toBe('r1');
  });

  it('leaves stack traces off warnings, so handled failures are not reported as errors', () => {
    const { log, lines } = capture();
    log.warn({ err: new Error('degraded') }, 'Adaptive engine unavailable');
    expect(lines[0]).not.toHaveProperty('stack_trace');
    expect(lines[0]!['severity']).toBe('WARNING');
  });

  it('still redacts passwords', () => {
    const { log, lines } = capture();
    log.info({ req: { body: { password: 'hunter2' } } }, 'request');
    expect(JSON.stringify(lines[0])).not.toContain('hunter2');
  });
});
