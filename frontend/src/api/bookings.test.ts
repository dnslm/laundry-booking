import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cancelBooking, getMyBookings } from './bookings';

const API_URL = import.meta.env.VITE_API_URL ?? '';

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

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getMyBookings', () => {
  it('loads active bookings from the API', async () => {
    const payload = [
      {
        id: 'bkg_1',
        machineId: 'm1',
        machineName: 'Машинка №1',
        date: '2026-12-11',
        start: '10:00',
        end: '12:00',
      },
    ];
    const fetchMock = mockFetch(200, payload);

    await expect(getMyBookings()).resolves.toEqual(payload);

    const [url, init] = fetchMock.mock.calls[0] ?? [];

    expect(url).toBe(`${API_URL}/api/bookings/my`);
    expect(init?.method ?? 'GET').toBe('GET');
  });
});

describe('cancelBooking', () => {
  it('sends a DELETE request to the booking endpoint', async () => {
    const fetchMock = mockFetch(204, null);

    await cancelBooking('bkg_1');

    const [url, init] = fetchMock.mock.calls[0] ?? [];

    expect(url).toBe(`${API_URL}/api/bookings/bkg_1`);
    expect(init?.method).toBe('DELETE');
  });

  it('encodes the booking id', async () => {
    const fetchMock = mockFetch(204, null);

    await cancelBooking('id with space');

    const [url] = fetchMock.mock.calls[0] ?? [];

    expect(url).toBe(`${API_URL}/api/bookings/id%20with%20space`);
  });

  it('explains CANCEL_TOO_LATE in plain words', async () => {
    mockFetch(409, {
      error: {
        code: 'CANCEL_TOO_LATE',
        message: 'Отмена позже допустимого срока.',
      },
    });

    await expect(cancelBooking('bkg_1')).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      code: 'CANCEL_TOO_LATE',
      message: 'Отменить бронь уже нельзя: до начала слота осталось слишком мало времени.',
    });
  });

  it('passes other API errors through', async () => {
    mockFetch(404, {
      error: {
        code: 'NOT_FOUND',
        message: 'Бронь не найдена.',
      },
    });

    await expect(cancelBooking('bkg_1')).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
      message: 'Бронь не найдена.',
    });
  });
});
