import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env.js', () => ({
  env: { ADAPTIVE_ENGINE_URL: 'http://adaptive-engine.test' },
}));
vi.mock('../../lib/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

import { AdaptiveEngineClient } from './adaptive.client.js';
import { logger } from '../../lib/logger.js';

// Mirrors the module-private constant in adaptive.client.ts (not exported).
const REQUEST_TIMEOUT_MS = 1_000;
const CIRCUIT_RESET_MS = 30_000;

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: () => Promise.resolve(body),
  } as Response;
}

describe('AdaptiveEngineClient circuit breaker', () => {
  let client: AdaptiveEngineClient;

  beforeEach(() => {
    client = new AdaptiveEngineClient();
    vi.stubGlobal('fetch', vi.fn());
    vi.mocked(logger.info).mockClear();
    vi.mocked(logger.warn).mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('returns the parsed response on success, calling the expected endpoint', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ theta: 0.5 }));

    const result = await client.estimate({ foo: 'bar' } as never);

    expect(result).toEqual({ theta: 0.5 });
    expect(fetch).toHaveBeenCalledWith('http://adaptive-engine.test/estimate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ foo: 'bar' }),
      signal: expect.any(AbortSignal),
    });
  });

  it('nextQuestion posts to the /next-question endpoint', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ questionId: 'q1' }));

    await client.nextQuestion({} as never);

    expect(fetch).toHaveBeenCalledWith(
      'http://adaptive-engine.test/next-question',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('nextQuestion is blocked while the circuit is open, same as estimate', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));
    for (let i = 0; i < 5; i++) {
      await client.estimate({} as never);
    }
    expect(fetch).toHaveBeenCalledTimes(5);

    const result = await client.nextQuestion({} as never);

    expect(result).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it('a successful nextQuestion resets the failure count, same as estimate', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));
    for (let i = 0; i < 4; i++) {
      await client.estimate({} as never);
    }

    vi.mocked(fetch).mockResolvedValue(jsonResponse({ questionId: 'q1' }));
    await client.nextQuestion({} as never);

    // If nextQuestion's success hadn't reset the count, one more failure
    // here would push it to 5 and open the circuit.
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));
    await client.estimate({} as never);
    expect(logger.warn).not.toHaveBeenCalledWith(
      expect.objectContaining({ failureCount: expect.any(Number) }),
      'Adaptive engine circuit breaker: OPEN — falling back to rule-based selection'
    );
  });

  it('returns null (not a throw) when a single request fails, and logs the failure', async () => {
    const networkError = new Error('network down');
    vi.mocked(fetch).mockRejectedValue(networkError);

    const result = await client.nextQuestion({} as never);

    expect(result).toBeNull();
    expect(logger.warn).toHaveBeenCalledWith({ err: networkError }, 'Adaptive engine request failed');
  });

  it('clears the abort timeout after the request settles', async () => {
    const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ theta: 0.5 }));

    await client.estimate({} as never);

    expect(clearTimeoutSpy).toHaveBeenCalled();
    clearTimeoutSpy.mockRestore();
  });

  it('aborts the underlying request after the timeout window elapses', async () => {
    vi.useFakeTimers();
    let capturedSignal: AbortSignal | undefined;
    vi.mocked(fetch).mockImplementation(((_url: string, init: RequestInit) => {
      capturedSignal = init.signal as AbortSignal;
      return new Promise(() => {
        /* never resolves — only the timeout should act */
      });
    }) as typeof fetch);

    void client.estimate({} as never);
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);

    expect(capturedSignal?.aborted).toBe(true);
  });

  it('treats an HTTP status derived from the response in the thrown error', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({}, false, 503));

    await client.estimate({} as never);

    expect(logger.warn).toHaveBeenCalledWith(
      { err: expect.objectContaining({ message: 'Adaptive engine returned 503' }) },
      'Adaptive engine request failed'
    );
  });

  it('does not open the circuit after only 4 consecutive failures', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));

    for (let i = 0; i < 4; i++) {
      await client.estimate({} as never);
    }
    // Still closed — a 5th call must still hit the network.
    await client.estimate({} as never);
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it('opens the circuit after 5 consecutive failures, logs it, and short-circuits further calls', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));

    for (let i = 0; i < 5; i++) {
      await client.estimate({} as never);
    }
    expect(fetch).toHaveBeenCalledTimes(5);
    expect(logger.warn).toHaveBeenCalledWith(
      { failureCount: 5 },
      'Adaptive engine circuit breaker: OPEN — falling back to rule-based selection'
    );

    // Circuit is now open — the 6th call must not hit the network at all.
    const result = await client.estimate({} as never);
    expect(result).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it('does not open the circuit again on the failure that immediately follows opening it', async () => {
    // Once open, failureCount keeps climbing past the threshold on every
    // short-circuited call attempt is irrelevant here since calls #6+ never
    // reach onFailure at all (canRequest blocks them) -- this guards the
    // `&& circuitState === 'closed'` guard specifically: a 6th real failure
    // while already open must not log "OPEN" a second time.
    vi.useFakeTimers();
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));
    for (let i = 0; i < 5; i++) {
      await client.estimate({} as never);
    }
    vi.mocked(logger.warn).mockClear();

    vi.advanceTimersByTime(CIRCUIT_RESET_MS + 1);
    await client.estimate({} as never); // half-open probe, fails again

    expect(logger.warn).not.toHaveBeenCalledWith(
      expect.objectContaining({ failureCount: expect.any(Number) }),
      'Adaptive engine circuit breaker: OPEN — falling back to rule-based selection'
    );
  });

  it('resets exactly at the reset boundary (>=, not strictly >)', async () => {
    vi.useFakeTimers();
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));
    for (let i = 0; i < 5; i++) {
      await client.estimate({} as never);
    }
    expect(fetch).toHaveBeenCalledTimes(5);

    vi.advanceTimersByTime(CIRCUIT_RESET_MS); // exactly at the boundary
    await client.estimate({} as never);
    expect(fetch).toHaveBeenCalledTimes(6); // already allowed through
  });

  it('still blocks one millisecond before the reset boundary', async () => {
    vi.useFakeTimers();
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));
    for (let i = 0; i < 5; i++) {
      await client.estimate({} as never);
    }

    vi.advanceTimersByTime(CIRCUIT_RESET_MS - 1);
    await client.estimate({} as never);
    expect(fetch).toHaveBeenCalledTimes(5); // still blocked
  });

  it('a failed half-open probe stays half_open and still allows the next attempt', async () => {
    vi.useFakeTimers();
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));
    for (let i = 0; i < 5; i++) {
      await client.estimate({} as never);
    }
    vi.advanceTimersByTime(CIRCUIT_RESET_MS + 1);

    // Probe fails -- circuit must remain half_open (not silently reopen and
    // block), so the very next call is still allowed through.
    await client.estimate({} as never);
    expect(fetch).toHaveBeenCalledTimes(6);
    await client.estimate({} as never);
    expect(fetch).toHaveBeenCalledTimes(7);
  });

  it('half-opens after the reset window and closes again on a successful probe, logging the recovery', async () => {
    vi.useFakeTimers();
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));

    for (let i = 0; i < 5; i++) {
      await client.estimate({} as never);
    }
    expect(fetch).toHaveBeenCalledTimes(5);

    // Still open — well within the 30s reset window.
    await client.estimate({} as never);
    expect(fetch).toHaveBeenCalledTimes(5);

    vi.advanceTimersByTime(30_001);
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ theta: 0.1 }));

    const probe = await client.estimate({} as never);
    expect(probe).toEqual({ theta: 0.1 });
    expect(fetch).toHaveBeenCalledTimes(6);
    expect(logger.info).toHaveBeenCalledWith('Adaptive engine circuit breaker: CLOSED (recovered)');

    // Circuit closed again — next failure shouldn't immediately reopen it.
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));
    await client.estimate({} as never);
    await client.estimate({} as never);
    expect(fetch).toHaveBeenCalledTimes(8);
  });

  it('does not log a recovery message when a request succeeds while the circuit was already closed', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ theta: 0.5 }));

    await client.estimate({} as never);

    expect(logger.info).not.toHaveBeenCalled();
  });

  it('treats a non-ok HTTP response as a failure', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ error: 'boom' }, false, 500));

    const result = await client.estimate({} as never);

    expect(result).toBeNull();
  });
});
