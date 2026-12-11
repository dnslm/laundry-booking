import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { clearLegacySessionStorage, shouldClearSession } from './session';

function createStorage(): Storage {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },
    clear: () => {
      store.clear();
    },
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('clearLegacySessionStorage', () => {
  it('removes the keys of the removed mock session layer', () => {
    localStorage.setItem('laundry.session.user.v1', '{"id":"user-1"}');
    localStorage.setItem('laundry.session.users.v1', '[]');
    localStorage.setItem('laundry.token', 'jwt-123');

    clearLegacySessionStorage();

    expect(localStorage.getItem('laundry.session.user.v1')).toBeNull();
    expect(localStorage.getItem('laundry.session.users.v1')).toBeNull();
    expect(localStorage.getItem('laundry.token')).toBe('jwt-123');
  });
});

describe('shouldClearSession', () => {
  it('clears the session on 401', () => {
    expect(shouldClearSession(new ApiError(401, 'Истёк токен.'))).toBe(true);
  });

  it('keeps the session on server and network errors', () => {
    expect(shouldClearSession(new ApiError(500, 'Ошибка сервера.'))).toBe(false);
    expect(shouldClearSession(new Error('Network error'))).toBe(false);
  });
});
