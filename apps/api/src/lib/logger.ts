import pino from 'pino';

import { env } from '../config/env.js';

const isProd = env.NODE_ENV === 'production';

// Cloud Logging only understands a string `severity`. With pino's numeric
// `level` alone, every line showed up with no severity at all.
const SEVERITY: Record<string, string> = {
  trace: 'DEBUG',
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARNING',
  error: 'ERROR',
  fatal: 'CRITICAL',
};

export const loggerOptions: pino.LoggerOptions = {
  level: isProd ? 'info' : 'debug',
  base: { service: 'cognimesh-api' },
  formatters: {
    level: (label, number) => ({ severity: SEVERITY[label] ?? 'DEFAULT', level: number }),
  },
  // Error Reporting groups entries by a top-level `stack_trace`. Error
  // level only, so caught-and-handled warnings don't show up as errors.
  mixin: (mergeObject, level) => {
    const stack = (mergeObject as { err?: { stack?: unknown } }).err?.stack;
    return level >= pino.levels.values['error']! && typeof stack === 'string' ? { stack_trace: stack } : {};
  },
  redact: {
    // Never log sensitive fields — even in development
    paths: ['req.headers.authorization', 'req.body.password', 'req.body.passwordHash'],
    censor: '[REDACTED]',
  },
};

export const logger = pino(
  loggerOptions,
  isProd
    ? undefined
    : pino.transport({
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname,severity' },
      })
);
