import { describe, expect, it, vi } from 'vitest';

import { retryUntilDeadline } from './retry.js';

function fakeClock() {
  let t = 0;
  const waits: number[] = [];
  return {
    waits,
    now: () => t,
    sleep: async (ms: number) => { waits.push(ms); t += ms; },
  };
}

describe('retryUntilDeadline', () => {
  it('returns at once when the first try works', async () => {
    const clock = fakeClock();
    await expect(retryUntilDeadline(async () => 'ok', { deadlineMs: 60_000, ...clock })).resolves.toBe('ok');
    expect(clock.waits).toEqual([]);
  });

  it('rides out a stall: backs off 1s, 2s, 4s and then succeeds', async () => {
    const clock = fakeClock();
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockRejectedValueOnce(new Error('timeout'))
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValue('connected');
    const onRetry = vi.fn();
    await expect(retryUntilDeadline(fn, { deadlineMs: 60_000, onRetry, ...clock })).resolves.toBe('connected');
    expect(clock.waits).toEqual([1000, 2000, 4000]);
    expect(onRetry).toHaveBeenCalledTimes(3);
  });

  it('caps each wait at maxDelayMs', async () => {
    const clock = fakeClock();
    const fn = vi.fn().mockRejectedValue(new Error('down'));
    await expect(retryUntilDeadline(fn, { deadlineMs: 60_000, maxDelayMs: 10_000, ...clock })).rejects.toThrow('down');
    expect(Math.max(...clock.waits)).toBe(10_000);
  });

  it('gives up with the last error once the next wait would pass the deadline', async () => {
    const clock = fakeClock();
    const fn = vi.fn().mockRejectedValue(new Error('still down'));
    await expect(retryUntilDeadline(fn, { deadlineMs: 60_000, ...clock })).rejects.toThrow('still down');
    expect(clock.waits.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(60_000);
  });

  it('calls onRetry with error, attempt number, and delay for each failure', async () => {
    const clock = fakeClock();
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('err1'))
      .mockRejectedValueOnce(new Error('err2'))
      .mockResolvedValue('ok');
    const onRetry = vi.fn();
    await retryUntilDeadline(fn, { deadlineMs: 60_000, onRetry, ...clock });

    expect(onRetry).toHaveBeenCalledTimes(2);
    expect(onRetry).toHaveBeenCalledWith(new Error('err1'), 1, 1000);
    expect(onRetry).toHaveBeenCalledWith(new Error('err2'), 2, 2000);
  });

  it('does not call onRetry when the first attempt succeeds', async () => {
    const clock = fakeClock();
    const onRetry = vi.fn();
    await retryUntilDeadline(async () => 'ok', { deadlineMs: 60_000, onRetry, ...clock });
    expect(onRetry).not.toHaveBeenCalled();
  });

  // --- Branch coverage: exercise default code paths ---

  it('uses default Date.now when now is not provided', async () => {
    // This test exercises the `options.now ?? Date.now` branch where `now` is
    // not provided.  We succeed on the first try so no real sleep occurs.
    const start = Date.now();
    await expect(
      retryUntilDeadline(async () => 'ok', {
        deadlineMs: 1000,
        sleep: async () => {}, // no-op sleep, avoids wall-clock wait
      })
    ).resolves.toBe('ok');
    // Sanity: the call completed quickly (first try succeeded)
    expect(Date.now() - start).toBeLessThan(5000);
  });

  it('uses default setTimeout-based sleep when sleep is not provided', async () => {
    // This test exercises the `options.sleep ?? setTimeout(...)` branch.
    // The function fails once with a 1s backoff, but the deadline is only 500ms
    // so it gives up before the real sleep completes.
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValue('ok');

    // deadline is tight enough that after the first failure (1s delay),
    // now() + delayMs > deadline, so we throw before sleeping.
    await expect(
      retryUntilDeadline(fn, {
        deadlineMs: 500,
      })
    ).rejects.toThrow('fail');
  });

  it('uses default 10_000 cap when maxDelayMs is not provided', async () => {
    // Exercises the `options.maxDelayMs ?? 10_000` branch.
    // After 5 failures the exponential backoff would be 16s, 32s, 64s —
    // all capped at 10_000.  We verify the cap is applied by checking
    // that no single wait exceeds 10_000 even though the formula produces higher values.
    const clock = fakeClock();
    const fn = vi.fn().mockRejectedValue(new Error('down'));

    // We use a 200s deadline so the loop only stops because 1s+2s+4s+8s+10s+10s+10s > 200s
    // (the capped delays accumulate past the deadline).
    await expect(
      retryUntilDeadline(fn, {
        deadlineMs: 200_000,
        // No maxDelayMs — should default to 10_000
        ...clock,
      })
    ).rejects.toThrow('down');

    // At attempt 5+ the formula is 16s, 32s, 64s — all should be capped
    expect(clock.waits.every((w) => w <= 10_000)).toBe(true);
    // At least one wait should have been capped (attempt 4+ would exceed 10s)
    const capped = clock.waits.filter((w) => w === 10_000);
    expect(capped.length).toBeGreaterThan(0);
  });
});
