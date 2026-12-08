import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/client';
import { shouldClearSession } from './session';

describe('shouldClearSession', () => {
  it('clears the session on 401', () => {
    expect(shouldClearSession(new ApiError(401, 'Истёк токен.'))).toBe(true);
  });

  it('keeps the session on server and network errors', () => {
    expect(shouldClearSession(new ApiError(500, 'Ошибка сервера.'))).toBe(false);
    expect(shouldClearSession(new Error('Network error'))).toBe(false);
  });
});
