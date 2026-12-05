import { formatMinutes, toMinutes } from './time.js';

/**
 * Booking rules live in the dorm settings, not in the code.
 * A dorm row is the single source of truth for time zone and rule numbers.
 */
export interface DormRules {
  timezone: string;
  openTime: string;
  closeTime: string;
  breakStart: string;
  breakEnd: string;
  slotDurationMinutes: number;
  bookingWindowDays: number;
  weeklyBookingLimit: number;
  cancelCutoffMinutes: number;
}

export interface SlotRange {
  start: string;
  end: string;
}

/**
 * Builds the slot grid for one day from the dorm settings.
 * Slots are never stored in the database, they are derived on every request.
 * A slot is skipped when it overlaps the laundry break.
 */
export function buildSlotRanges(rules: DormRules): SlotRange[] {
  if (!Number.isInteger(rules.slotDurationMinutes) || rules.slotDurationMinutes <= 0) {
    throw new Error(`Invalid slot duration: ${rules.slotDurationMinutes}`);
  }

  const open = toMinutes(rules.openTime);
  const close = toMinutes(rules.closeTime);
  const breakStart = toMinutes(rules.breakStart);
  const breakEnd = toMinutes(rules.breakEnd);

  if (close <= open) {
    throw new Error(`Close time ${rules.closeTime} must be after open time ${rules.openTime}`);
  }

  const slots: SlotRange[] = [];

  for (
    let cursor = open;
    cursor + rules.slotDurationMinutes <= close;
    cursor += rules.slotDurationMinutes
  ) {
    const slotEnd = cursor + rules.slotDurationMinutes;
    const overlapsBreak = cursor < breakEnd && slotEnd > breakStart;

    if (!overlapsBreak) {
      slots.push({
        start: formatMinutes(cursor),
        end: formatMinutes(slotEnd),
      });
    }
  }

  return slots;
}
