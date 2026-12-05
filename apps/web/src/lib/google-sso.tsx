'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import { setAccessToken } from './auth';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
/** Without a client ID, pages hide the Google button rather than show a dead one. */
export const GOOGLE_SSO_CONFIGURED = GOOGLE_CLIENT_ID !== '';
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';
const SSO_STORAGE_PREFIX = 'mm_sso_';

interface UseGoogleSSOOptions {
  role: 'teacher' | 'student';
  onSuccess: () => void;
  onError: (message: string) => void;
}

function base64urlEncode(buffer: Uint8Array): string {
  return btoa(String.fromCharCode(...buffer))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

function randomBase64url(bytes: number): string {
  return base64urlEncode(crypto.getRandomValues(new Uint8Array(bytes)));
}

async function generatePkce(): Promise<{ verifier: string; challenge: string }> {
  const verifier = randomBase64url(32);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64urlEncode(new Uint8Array(digest));
  return { verifier, challenge };
}

/**
 * Google SSO via authorization code flow with PKCE + CSRF state + OIDC nonce.
 *
 * Defenses:
 *  - PKCE (S256):           binds the code to the browser session
 *  - state (CSRF token):    prevents login-CSRF + binds callback to this tab
 *  - OIDC nonce:            signed into the ID token; prevents token replay
 *
 * Flow:
 *  1. Click → generate { codeVerifier, stateToken, idTokenNonce }
 *  2. Store { role, codeVerifier, idTokenNonce } in sessionStorage under stateToken
 *  3. Redirect to Google with code_challenge + state + nonce
 *  4. Google redirects back to /login?code=xxx&state=stateToken
 *  5. Hook reads sessionStorage by state, sends { code, codeVerifier, idTokenNonce }
 *  6. Backend verifies PKCE + ID-token nonce, creates/finds user, issues JWT
 */
export function useGoogleSSO({ role, onSuccess, onError }: UseGoogleSSOOptions) {
  const [pending, setPending] = useState(false);
  const callbackRef = useRef({ onSuccess, onError, role });
  // Runs after every render (no deps), not during render itself — refs
  // aren't meant to be written while rendering (see
  // https://react.dev/reference/react/useRef#caveats).
  useEffect(() => {
    callbackRef.current = { onSuccess, onError, role };
  });

  // On mount: check if Google redirected back with a code (or an error) in the URL
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const errorParam = params.get('error');
    const code = params.get('code');
    const stateToken = params.get('state');

    // Google sends ?error=access_denied when the user cancels consent
    if (errorParam) {
      window.history.replaceState(null, '', window.location.pathname);
      const description = params.get('error_description');
      callbackRef.current.onError(
        errorParam === 'access_denied'
          ? 'Google sign-in was cancelled.'
          : `Google sign-in failed: ${description ?? errorParam}`
      );
      return;
    }

    if (!code || !stateToken) return;

    // Clean URL immediately before any async work
    window.history.replaceState(null, '', window.location.pathname);

    const storageKey = `${SSO_STORAGE_PREFIX}${stateToken}`;
    const stored = sessionStorage.getItem(storageKey);
    sessionStorage.removeItem(storageKey);

    if (!stored) {
      callbackRef.current.onError('Google sign-in failed: invalid or missing state');
      return;
    }

    let ssoRole: 'teacher' | 'student';
    let codeVerifier: string;
    let idTokenNonce: string;
    try {
      const parsed = JSON.parse(stored) as {
        role: string;
        codeVerifier: string;
        idTokenNonce: string;
      };
      ssoRole = parsed.role === 'student' ? 'student' : 'teacher';
      codeVerifier = parsed.codeVerifier;
      idTokenNonce = parsed.idTokenNonce;
    } catch {
      callbackRef.current.onError('Google sign-in failed: corrupted session state');
      return;
    }

    const redirectUri = window.location.origin + window.location.pathname;

    // Necessarily synchronous, not a fixable "cascading render": whether
    // this effect even has async work to do (a Google redirect landed on
    // this page) can only be known by reading window.location inside the
    // effect itself, so there's no earlier point to set `pending` from.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPending(true);
    fetch(`${API_BASE}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ code, redirectUri, role: ssoRole, codeVerifier, idTokenNonce }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({ message: 'Google sign-in failed' }));
          throw new Error((body as { message?: string }).message ?? `Google sign-in failed (${res.status})`);
        }
        return res.json() as Promise<{
          data: { isNewUser: boolean; displayName: string; accessToken: string };
        }>;
      })
      .then((data) => {
        // The httpOnly cookie alone isn't reliable cross-site (Safari
        // blocks it outright) — this Bearer token is what actually makes
        // every subsequent API call authenticated in that case.
        setAccessToken(data.data.accessToken);
        localStorage.setItem('mindmesh_display_name', data.data.displayName);
        callbackRef.current.onSuccess();
      })
      .catch((err: Error) => callbackRef.current.onError(err.message))
      .finally(() => setPending(false));
  }, []);

  const signIn = useCallback(async () => {
    if (!GOOGLE_CLIENT_ID) return;

    const { verifier, challenge } = await generatePkce();
    const stateToken = randomBase64url(16);
    const idTokenNonce = randomBase64url(16);

    sessionStorage.setItem(
      `${SSO_STORAGE_PREFIX}${stateToken}`,
      JSON.stringify({
        role: callbackRef.current.role,
        codeVerifier: verifier,
        idTokenNonce,
      })
    );

    const redirectUri = window.location.origin + window.location.pathname;

    const authUrl =
      `https://accounts.google.com/o/oauth2/v2/auth` +
      `?client_id=${encodeURIComponent(GOOGLE_CLIENT_ID)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent('openid email profile')}` +
      `&state=${encodeURIComponent(stateToken)}` +
      `&nonce=${encodeURIComponent(idTokenNonce)}` +
      `&code_challenge=${encodeURIComponent(challenge)}` +
      `&code_challenge_method=S256` +
      `&access_type=offline` +
      `&prompt=select_account`;

    window.location.href = authUrl;
  }, []);

  return { signIn, pending, isConfigured: !!GOOGLE_CLIENT_ID };
}
