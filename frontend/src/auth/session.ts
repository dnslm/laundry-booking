import { ApiError } from '../api/client';

/**
 * These keys were used by the temporary mock session layer removed in PR #54.
 * A browser that visited the old build still has them, so remove them on start.
 */
const LEGACY_SESSION_KEYS = ['laundry.session.user.v1', 'laundry.session.users.v1'];

export function clearLegacySessionStorage(): void {
  for (const key of LEGACY_SESSION_KEYS) {
    localStorage.removeItem(key);
  }
}

/**
 * A 401 means the token is missing, invalid or expired, so the stored session
 * must be removed. Network and server errors must not delete a possibly valid token.
 */
export function shouldClearSession(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
