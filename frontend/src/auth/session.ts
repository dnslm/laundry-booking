import { ApiError } from '../api/client';

/**
 * A 401 means the token is missing, invalid or expired, so the stored session
 * must be removed. Network and server errors must not delete a possibly valid token.
 */
export function shouldClearSession(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
