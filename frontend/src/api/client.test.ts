import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, clearToken, getErrorMessage, getToken, request, setToken } from './client';

const TOKEN_KEY = 'laundry.token';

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

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });

  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }

  throw new Error('Expected the request to fail.');
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('token helpers', () => {
  it('stores, reads and clears the token', () => {
    expect(getToken()).toBeNull();

    setToken('jwt-123');

    expect(getToken()).toBe('jwt-123');
    expect(localStorage.getItem(TOKEN_KEY)).toBe('jwt-123');

    clearToken();

    expect(getToken()).toBeNull();
  });
});

describe('getErrorMessage', () => {
  it('uses the message of an ApiError', () => {
    expect(getErrorMessage(new ApiError(409, 'Отменять уже поздно.'))).toBe('Отменять уже поздно.');
  });

  it('returns a fallback for unknown errors', () => {
    expect(getErrorMessage(new Error('boom'))).toBe(
      'Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.',
    );
  });
});

describe('request', () => {
  it('returns the parsed payload on success', async () => {
    const fetchMock = mockFetch(200, { id: 'booking-1' });

    await expect(request<{ id: string }>('/api/bookings/my')).resolves.toEqual({
      id: 'booking-1',
    });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    const headers = new Headers(init?.headers);
    const expectedUrl = `${import.meta.env.VITE_API_URL ?? ''}/api/bookings/my`;

    expect(url).toBe(expectedUrl);
    expect(headers.get('Accept')).toBe('application/json');
    expect(headers.get('Authorization')).toBeNull();
  });

  it('sends the stored token as a bearer header', async () => {
    setToken('jwt-123');
    const fetchMock = mockFetch(200, {});

    await request('/api/auth/me');

    const init = fetchMock.mock.calls[0]?.[1];
    const headers = new Headers(init?.headers);

    expect(headers.get('Authorization')).toBe('Bearer jwt-123');
  });

  it('sets a JSON content type when a body is present', async () => {
    const fetchMock = mockFetch(200, {});

    await request('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({ machineId: 'm1' }),
    });

    const init = fetchMock.mock.calls[0]?.[1];
    const headers = new Headers(init?.headers);

    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('turns an error response into an ApiError with code and message', async () => {
    mockFetch(409, {
      error: { code: 'CANCEL_TOO_LATE', message: 'Отменять можно не позже чем за 2 часа.' },
    });

    await expect(request('/api/bookings/1')).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      code: 'CANCEL_TOO_LATE',
      message: 'Отменять можно не позже чем за 2 часа.',
    });
  });

  it('reads field errors from the error envelope', async () => {
    mockFetch(400, {
      error: {
        message: 'Проверьте поля.',
        fields: { login: 'Занят', password: 'Слишком короткий' },
      },
    });

    const error = await captureError(request('/api/auth/register'));

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).fields).toEqual({
      login: 'Занят',
      password: 'Слишком короткий',
    });
  });

  it('maps a single field error to fields', async () => {
    mockFetch(400, { error: { field: 'login', message: 'Логин занят.' } });

    const error = await captureError(request('/api/auth/register'));

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toBe('Логин занят.');
    expect((error as ApiError).fields).toEqual({ login: 'Логин занят.' });
  });

  it('falls back to a generic message when the body is not JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('not json');
        },
      }),
    );

    await expect(request('/api/bookings/my')).rejects.toMatchObject({
      status: 500,
      message: 'Не удалось выполнить запрос.',
    });
  });
});
