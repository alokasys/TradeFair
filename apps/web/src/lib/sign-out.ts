import { api } from './api';

/**
 * Signs out for real: api.auth.logout() revokes the refresh token on the
 * server and clears the cookies, then /login loads fresh. A full page load,
 * not router.replace: it drops getMe()'s in-memory cache, which otherwise
 * bounces /login straight back to /dashboard.
 */
export async function signOut(): Promise<void> {
  await api.auth.logout();
  window.location.replace('/login');
}
