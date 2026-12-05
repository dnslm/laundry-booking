import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BOOKING_WINDOW_DAYS,
  addDays,
  formatDateKey,
  formatDayLabel,
  formatLongDate,
  formatTimeRange,
  getBookingDayKeys,
  isPastSlot,
} from './date';

describe('formatDateKey', () => {
  it('formats a date as YYYY-MM-DD with leading zeros', () => {
    expect(formatDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('addDays', () => {
  it('returns a new date shifted by the given number of days', () => {
    const base = new Date(2026, 11, 31);
    const next = addDays(base, 1);

    expect(next).not.toBe(base);
    expect(formatDateKey(next)).toBe('2027-01-01');
    expect(formatDateKey(base)).toBe('2026-12-31');
  });
});

describe('getBookingDayKeys', () => {
  it('returns the booking window starting from the given day', () => {
    const days = getBookingDayKeys(new Date(2026, 11, 8));

    expect(days).toHaveLength(BOOKING_WINDOW_DAYS);
    expect(days[0]).toBe('2026-12-08');
    expect(days[days.length - 1]).toBe('2026-12-14');
  });
});

describe('formatDayLabel', () => {
  const today = new Date(2026, 11, 8);

  it('marks today and tomorrow', () => {
    expect(formatDayLabel('2026-12-08', today)).toBe('Сегодня');
    expect(formatDayLabel('2026-12-09', today)).toBe('Завтра');
  });

  it('formats another day of the window', () => {
    const label = formatDayLabel('2026-12-10', today);

    expect(label).not.toBe('Сегодня');
    expect(label).not.toBe('Завтра');
    expect(label).toContain('10');
  });
});

describe('formatLongDate', () => {
  it('formats a long date in Russian', () => {
    const label = formatLongDate('2026-12-08');

    expect(label).toContain('8');
    expect(label).toContain('декабря');
  });
});

describe('formatTimeRange', () => {
  it('joins start and end with an en dash', () => {
    expect(formatTimeRange('09:00', '11:00')).toBe('09:00–11:00');
  });
});

describe('isPastSlot', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('compares the slot start with the current time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 8, 12, 0, 0));

    expect(isPastSlot('2026-12-08', '11:00')).toBe(true);
    expect(isPastSlot('2026-12-08', '12:00')).toBe(false);
    expect(isPastSlot('2026-12-08', '13:00')).toBe(false);
    expect(isPastSlot('2026-12-09', '09:00')).toBe(false);
  });
});
