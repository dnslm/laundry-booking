import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BOOKING_WINDOW_DAYS,
  DORM_TIME_ZONE,
  addDays,
  formatDateKey,
  formatDayLabel,
  formatLongDate,
  formatTimeKey,
  formatTimeRange,
  getBookingDayKeys,
  isPastSlot,
} from './date';

describe('formatDateKey', () => {
  it('formats the dorm calendar date with leading zeros', () => {
    expect(formatDateKey(new Date('2026-01-05T12:00:00Z'))).toBe('2026-01-05');
  });

  it('uses the requested time zone across the UTC day boundary', () => {
    const now = new Date('2026-12-05T20:30:00Z');

    expect(formatDateKey(now, DORM_TIME_ZONE)).toBe('2026-12-06');
    expect(formatDateKey(now, 'America/New_York')).toBe('2026-12-05');
    expect(formatDateKey(now, 'UTC')).toBe('2026-12-05');
  });
});

describe('formatTimeKey', () => {
  it('returns the dorm wall-clock time instead of the browser time', () => {
    const now = new Date('2026-12-05T20:30:00Z');

    expect(formatTimeKey(now, DORM_TIME_ZONE)).toBe('01:30');
    expect(formatTimeKey(now, 'America/New_York')).toBe('15:30');
  });
});

describe('addDays', () => {
  it('returns a new date key shifted by the given number of days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });
});

describe('getBookingDayKeys', () => {
  it('returns the booking window starting from the dorm date', () => {
    const days = getBookingDayKeys(new Date('2026-12-08T12:00:00Z'));

    expect(days).toHaveLength(BOOKING_WINDOW_DAYS);
    expect(days[0]).toBe('2026-12-08');
    expect(days[days.length - 1]).toBe('2026-12-14');
  });

  it('starts from the local date of another time zone', () => {
    const now = new Date('2026-12-05T20:30:00Z');

    expect(getBookingDayKeys(now, DORM_TIME_ZONE)[0]).toBe('2026-12-06');
    expect(getBookingDayKeys(now, 'America/New_York')[0]).toBe('2026-12-05');
  });
});

describe('formatDayLabel', () => {
  const now = new Date('2026-12-05T20:30:00Z');

  it('marks today and tomorrow in the dorm time zone', () => {
    expect(formatDayLabel('2026-12-06', now, DORM_TIME_ZONE)).toBe('Сегодня');
    expect(formatDayLabel('2026-12-07', now, DORM_TIME_ZONE)).toBe('Завтра');
  });

  it('does not treat the UTC date as today after midnight in the dorm', () => {
    expect(formatDayLabel('2026-12-05', now, DORM_TIME_ZONE)).not.toBe('Сегодня');
  });

  it('formats another day of the window', () => {
    const label = formatDayLabel('2026-12-10', new Date('2026-12-08T12:00:00Z'));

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

  it('compares the slot start with the dorm wall clock', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-08T09:00:00Z'));

    expect(isPastSlot('2026-12-08', '13:00')).toBe(true);
    expect(isPastSlot('2026-12-08', '14:00')).toBe(true);
    expect(isPastSlot('2026-12-08', '15:00')).toBe(false);
    expect(isPastSlot('2026-12-09', '09:00')).toBe(false);
  });

  it('does not shift the date near midnight in another browser zone', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-05T20:30:00Z'));

    expect(isPastSlot('2026-12-05', '21:00', new Date(), DORM_TIME_ZONE)).toBe(true);
    expect(isPastSlot('2026-12-06', '09:00', new Date(), DORM_TIME_ZONE)).toBe(false);
    expect(isPastSlot('2026-12-05', '21:00', new Date(), 'America/New_York')).toBe(false);
  });
});
