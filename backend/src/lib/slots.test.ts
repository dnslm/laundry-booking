import { describe, expect, it } from 'vitest';
import { buildSlotRanges } from './slots.js';
import type { DormRules } from './slots.js';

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

function startsOf(settings: DormRules): string[] {
  return buildSlotRanges(settings).map((slot) => slot.start);
}

describe('buildSlotRanges', () => {
  it('builds two-hour slots around the laundry break', () => {
    expect(buildSlotRanges(rules)).toEqual([
      { start: '09:00', end: '11:00' },
      { start: '11:00', end: '13:00' },
      { start: '15:00', end: '17:00' },
      { start: '17:00', end: '19:00' },
      { start: '19:00', end: '21:00' },
      { start: '21:00', end: '23:00' },
    ]);
  });

  it('follows the slot duration from the dorm settings', () => {
    expect(startsOf({ ...rules, slotDurationMinutes: 60 })).toEqual([
      '09:00',
      '10:00',
      '11:00',
      '12:00',
      '15:00',
      '16:00',
      '17:00',
      '18:00',
      '19:00',
      '20:00',
      '21:00',
      '22:00',
    ]);
  });

  it('does not reserve a break when its bounds are equal', () => {
    expect(startsOf({ ...rules, breakStart: '13:00', breakEnd: '13:00' })).toEqual([
      '09:00',
      '11:00',
      '13:00',
      '15:00',
      '17:00',
      '19:00',
      '21:00',
    ]);
  });

  it('rejects settings that cannot produce slots', () => {
    expect(() => buildSlotRanges({ ...rules, slotDurationMinutes: 0 })).toThrow();
    expect(() => buildSlotRanges({ ...rules, openTime: '23:00', closeTime: '09:00' })).toThrow();
  });
});
