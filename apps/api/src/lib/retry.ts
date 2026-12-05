/**
 * Retries `fn` with exponential backoff (1s, 2s, 4s, ... capped) until it
 * succeeds or the next wait would pass the deadline; then rethrows the last
 * error. `sleep` and `now` are injectable for tests.
 */
export async function retryUntilDeadline<T>(
  fn: () => Promise<T>,
  options: {
    deadlineMs: number;
    maxDelayMs?: number;
    onRetry?: (err: unknown, attempt: number, delayMs: number) => void;
    sleep?: (ms: number) => Promise<void>;
    now?: () => number;
  }
): Promise<T> {
  const now = options.now ?? Date.now;
  // v8 ignore next - default sleep uses real setTimeout; tests always inject a fake clock
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const deadline = now() + options.deadlineMs;
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const delayMs = Math.min(1000 * 2 ** (attempt - 1), options.maxDelayMs ?? 10_000);
      if (now() + delayMs > deadline) throw err;
      options.onRetry?.(err, attempt, delayMs);
      await sleep(delayMs);
    }
  }
}
