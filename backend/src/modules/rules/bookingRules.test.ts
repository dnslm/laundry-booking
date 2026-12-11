import { describe, expect, it } from 'vitest';
import { checkBookingRules, checkCancellationRules } from './bookingRules.js';
import type { DormRules } from '../../lib/slots.js';

const rules: DormRules = {
  timezone: 'Asia/Yekaterinburg',
  openTime: '09:00',
  closeTime: '23:00',
  breakStart: '13:00',
  breakEnd: '15:00',
  slotDurationMinutes: 120,
  bookingWindowDays: 7,
  weeklyBookingLimit: 3,
  cancelCutoffMinutes: 120,
};

// Saturday 5 December 2026, 10:00 in Yekaterinburg.
const now = new Date('2026-12-05T05:00:00Z');

function booking(date: string, start: string, weeklyBookingsCount = 0, sameTimeBookingsCount = 0) {
  return checkBookingRules({
    date,
    start,
    rules,
    now,
    weeklyBookingsCount,
    sameTimeBookingsCount,
  });
}

describe('checkBookingRules', () => {
  it('allows a future slot inside the window', () => {
    expect(booking('2026-12-06', '15:00')).toBeNull();
    expect(booking('2026-12-11', '09:00')).toBeNull();
  });

  it('rejects slots outside the grid', () => {
    const violation = booking('2026-12-06', '13:00');

    expect(violation?.code).toBe('VALIDATION_ERROR');
    expect(violation?.status).toBe(400);
  });

  it('rejects past days', () => {
    expect(booking('2026-12-04', '15:00')?.code).toBe('VALIDATION_ERROR');
  });

  it('rejects days after the booking window', () => {
    expect(booking('2026-12-12', '15:00')?.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a slot that already started today', () => {
    expect(booking('2026-12-05', '09:00')?.code).toBe('VALIDATION_ERROR');
    expect(booking('2026-12-05', '11:00')).toBeNull();
  });

  it('enforces the weekly booking limit', () => {
    expect(booking('2026-12-06', '15:00', 2)).toBeNull();

    const violation = booking('2026-12-06', '15:00', 3);

    expect(violation?.status).toBe(409);
    expect(violation?.code).toBe('WEEKLY_LIMIT_REACHED');
  });

  it('rejects a second booking at the same time on another machine', () => {
    const violation = booking('2026-12-06', '15:00', 0, 1);

    expect(violation?.status).toBe(409);
    expect(violation?.code).toBe('BOOKING_OVERLAP');
  });

  it('allows a neighbouring slot when the user books another time', () => {
    expect(booking('2026-12-06', '17:00', 0, 0)).toBeNull();
  });

  it('reports the overlap before the weekly limit', () => {
    expect(booking('2026-12-06', '15:00', 3, 1)?.code).toBe('BOOKING_OVERLAP');
  });

  it('uses the dorm time zone instead of the server time zone', () => {
    // 20:30 UTC is still 5 December in UTC but already 6 December in Yekaterinburg.
    const lateEvening = new Date('2026-12-05T20:30:00Z');
    const base = { date: '2026-12-05', start: '21:00', now: lateEvening };

    const yekaterinburgResult = checkBookingRules({
      ...base,
      rules,
      weeklyBookingsCount: 0,
      sameTimeBookingsCount: 0,
    });
    const utcResult = checkBookingRules({
      ...base,
      rules: { ...rules, timezone: 'UTC' },
      weeklyBookingsCount: 0,
      sameTimeBookingsCount: 0,
    });

    expect(yekaterinburgResult?.message).toBe('Нельзя бронировать прошедший день.');
    expect(utcResult).toBeNull();
  });
});

describe('checkCancellationRules', () => {
  const slot = { date: '2026-12-06', start: '15:00', rules };

  it('allows cancellation exactly at the cutoff', () => {
    const exactlyTwoHoursBefore = new Date('2026-12-06T08:00:00Z');

    expect(checkCancellationRules({ ...slot, now: exactlyTwoHoursBefore })).toBeNull();
  });

  it('rejects cancellation later than the cutoff', () => {
    const oneMinuteLater = new Date('2026-12-06T08:01:00Z');
    const violation = checkCancellationRules({ ...slot, now: oneMinuteLater });

    expect(violation?.status).toBe(409);
    expect(violation?.code).toBe('CANCEL_TOO_LATE');
  });
});
