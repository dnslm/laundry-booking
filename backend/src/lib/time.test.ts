import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMinutes,
  formatMinutes,
  getDateKey,
  getTimeKey,
  getWeekRange,
  isValidDateKey,
  isValidTimeKey,
  toMinutes,
  wallClockMs,
} from './time.js';

const TZ = 'Asia/Yekaterinburg';

describe('getDateKey', () => {
  it('returns the local date across the UTC day boundary', () => {
    expect(getDateKey(new Date('2026-12-05T18:59:00Z'), TZ)).toBe('2026-12-05');
    expect(getDateKey(new Date('2026-12-05T20:30:00Z'), TZ)).toBe('2026-12-06');
  });

  it('uses the requested time zone instead of the machine zone', () => {
    const now = new Date('2026-12-05T20:30:00Z');

    expect(getDateKey(now, 'America/New_York')).toBe('2026-12-05');
    expect(getDateKey(now, 'UTC')).toBe('2026-12-05');
    expect(getTimeKey(now, 'America/New_York')).toBe('15:30');
  });
});

describe('getTimeKey', () => {
  it('returns local time in HH:mm', () => {
    expect(getTimeKey(new Date('2026-12-05T09:00:00Z'), TZ)).toBe('14:00');
  });

  it('uses 00:00 instead of 24:00 at midnight', () => {
    expect(getTimeKey(new Date('2026-12-04T19:00:00Z'), TZ)).toBe('00:00');
  });
});

describe('addDays', () => {
  it('crosses months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });
});

describe('getWeekRange', () => {
  it('returns Monday and Sunday for any day of the week', () => {
    expect(getWeekRange('2026-11-30')).toEqual({ start: '2026-11-30', end: '2026-12-06' });
    expect(getWeekRange('2026-12-05')).toEqual({ start: '2026-11-30', end: '2026-12-06' });
    expect(getWeekRange('2026-12-06')).toEqual({ start: '2026-11-30', end: '2026-12-06' });
  });

  it('keeps Monday in the same week', () => {
    expect(getWeekRange('2026-12-07')).toEqual({ start: '2026-12-07', end: '2026-12-13' });
  });
});

describe('isValidDateKey', () => {
  it('accepts only real calendar dates in YYYY-MM-DD', () => {
    expect(isValidDateKey('2026-12-05')).toBe(true);
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(isValidDateKey('2026-2-3')).toBe(false);
    expect(isValidDateKey('05.12.2026')).toBe(false);
  });
});

describe('isValidTimeKey', () => {
  it('accepts 24-hour times from 00:00 to 23:59', () => {
    expect(isValidTimeKey('00:00')).toBe(true);
    expect(isValidTimeKey('09:30')).toBe(true);
    expect(isValidTimeKey('23:59')).toBe(true);
    expect(isValidTimeKey('24:00')).toBe(false);
    expect(isValidTimeKey('9:00')).toBe(false);
  });
});

describe('minutes helpers', () => {
  it('converts between minutes and time keys', () => {
    expect(toMinutes('09:30')).toBe(570);
    expect(formatMinutes(570)).toBe('09:30');
    expect(addMinutes('22:30', 30)).toBe('23:00');
  });

  it('rejects a time that leaves the current day', () => {
    expect(() => addMinutes('23:30', 30)).toThrow();
  });
});

describe('wallClockMs', () => {
  it('measures local wall-clock distance inside one time zone', () => {
    expect(wallClockMs('2026-12-05', '14:00') - wallClockMs('2026-12-05', '12:00')).toBe(
      2 * 60 * 60 * 1000,
    );
  });
});
