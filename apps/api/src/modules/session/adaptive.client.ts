/**
 * HTTP client for the adaptive engine (Python/FastAPI service).
 * Includes a circuit breaker: if the engine is slow or down,
 * fall back to rule-based question selection.
 */
import type {
  EstimateRequest,
  EstimateResponse,
  NextQuestionRequest,
  NextQuestionResponse,
} from '@cognimesh/shared-types';

import { GoogleAuth } from 'google-auth-library';

import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';

// Long enough for a healthy scipy MAP estimation under load; short enough
// that a genuinely-down engine still fails fast into the rule-based fallback.
const REQUEST_TIMEOUT_MS = 1_000;
const CIRCUIT_OPEN_THRESHOLD = 5; // Consecutive failures before opening
const CIRCUIT_RESET_MS = 30_000; // 30 seconds before trying again
// ADC's metadata-server lookup can take seconds to fail somewhere with no
// metadata server at all (e.g. local dev) — far more than this client's own
// REQUEST_TIMEOUT_MS budget. Capped well under it so a missing/slow ADC
// never makes every call pay a multi-second tax before falling through.
const ID_TOKEN_TIMEOUT_MS = 300;

type CircuitState = 'closed' | 'open' | 'half_open';

// Adaptive-engine is a locked-down Cloud Run service (no public invoker) in
// production, so calls need a Google-signed ID token for its own URL as the
// audience. On Cloud Run this comes from the attached service account via
// ADC with no extra config; locally there's no IAM check on the other end,
// so a failed token fetch is swallowed and the request just goes out
// unauthenticated, matching this client's existing fail-soft design.
const googleAuth = new GoogleAuth();

export class AdaptiveEngineClient {
  private failureCount = 0;
  private circuitState: CircuitState = 'closed';
  private lastFailureTime = 0;

  async estimate(request: EstimateRequest): Promise<EstimateResponse | null> {
    if (!this.canRequest()) return null;

    try {
      const response = await this.fetch<EstimateResponse>('/estimate', request);
      this.onSuccess();
      return response;
    } catch (err) {
      this.onFailure(err);
      return null;
    }
  }

  async nextQuestion(request: NextQuestionRequest): Promise<NextQuestionResponse | null> {
    if (!this.canRequest()) return null;

    try {
      const response = await this.fetch<NextQuestionResponse>('/next-question', request);
      this.onSuccess();
      return response;
    } catch (err) {
      this.onFailure(err);
      return null;
    }
  }

  private canRequest(): boolean {
    if (this.circuitState === 'closed') return true;

    if (this.circuitState === 'open') {
      const elapsed = Date.now() - this.lastFailureTime;
      if (elapsed >= CIRCUIT_RESET_MS) {
        this.circuitState = 'half_open';
        return true;
      }
      return false;
    }

    return true; // half_open: allow one probe request
  }

  private onSuccess(): void {
    this.failureCount = 0;
    if (this.circuitState !== 'closed') {
      logger.info('Adaptive engine circuit breaker: CLOSED (recovered)');
      this.circuitState = 'closed';
    }
  }

  private onFailure(err: unknown): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= CIRCUIT_OPEN_THRESHOLD && this.circuitState === 'closed') {
      this.circuitState = 'open';
      logger.warn(
        { failureCount: this.failureCount },
        'Adaptive engine circuit breaker: OPEN — falling back to rule-based selection'
      );
    } else {
      logger.warn({ err }, 'Adaptive engine request failed');
    }
  }

  private async fetch<T>(path: string, body: unknown): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(env.ADAPTIVE_ENGINE_URL);
    if (!isLocal) {
      try {
        // If the timeout wins the race, the ADC lookup is left running —
        // attach a no-op catch so its eventual rejection doesn't surface
        // later as an unhandled rejection (fatal, per server.ts's global
        // handler).
        const idTokenPromise = googleAuth
          .getIdTokenClient(env.ADAPTIVE_ENGINE_URL)
          .then((client) => client.getRequestHeaders());
        idTokenPromise.catch(() => {});

        const authHeaders = await Promise.race([
          idTokenPromise,
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('ID token fetch timed out')), ID_TOKEN_TIMEOUT_MS)
          ),
        ]);
        // getRequestHeaders() returns a WHATWG Headers instance, not a plain
        // object — Object.assign wouldn't copy its entries.
        Object.assign(headers, Object.fromEntries(authHeaders));
      } catch {
        // No ADC available or it was too slow — proceed unauthenticated.
      }
    }

    try {
      const response = await fetch(`${env.ADAPTIVE_ENGINE_URL}${path}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Adaptive engine returned ${response.status}`);
      }

      return response.json() as Promise<T>;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
