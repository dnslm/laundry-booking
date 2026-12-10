import { buildSlotRanges } from '../../lib/slots.js';
import type { DormRules } from '../../lib/slots.js';
import { addDays, getDateKey, getTimeKey, wallClockMs } from '../../lib/time.js';

const MS_IN_MINUTE = 60_000;

/**
 * A rule violation with the HTTP status and the API error code it maps to.
 * Rules stay pure: they decide what is wrong, routes decide how to answer.
 */
export interface RuleViolation {
  status: number;
  code: string;
  message: string;
}

export interface BookingRuleInput {
  date: string;
  start: string;
  rules: DormRules;
  now: Date;
  weeklyBookingsCount: number;
  /**
   * How many active bookings the user already has on the same date and start,
   * on any machine. Slots have a fixed length and never partially overlap,
   * so the same date and start is the same time.
   */
  sameTimeBookingsCount: number;
}

function currentWallClockMs(now: Date, timeZone: string): number {
  return wallClockMs(getDateKey(now, timeZone), getTimeKey(now, timeZone));
}

/**
 * Checks a new booking against the dorm rules. Returns the first violation
 * or null when the request passes all checks. Slots must match the grid.
 */
export function checkBookingRules(input: BookingRuleInput): RuleViolation | null {
  const { date, start, rules, now, weeklyBookingsCount, sameTimeBookingsCount } = input;

  const slotExists = buildSlotRanges(rules).some((slot) => slot.start === start);

  if (!slotExists) {
    return {
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Такого слота нет в расписании.',
    };
  }

  const today = getDateKey(now, rules.timezone);
  const lastDay = addDays(today, rules.bookingWindowDays - 1);

  if (date < today) {
    return {
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Нельзя бронировать прошедший день.',
    };
  }

  if (date > lastDay) {
    return {
      status: 400,
      code: 'VALIDATION_ERROR',
      message: `Запись открыта только на ${rules.bookingWindowDays} дней вперёд.`,
    };
  }

  if (currentWallClockMs(now, rules.timezone) >= wallClockMs(date, start)) {
    return {
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Этот слот уже начался.',
    };
  }

  if (sameTimeBookingsCount > 0) {
    return {
      status: 409,
      code: 'BOOKING_OVERLAP',
      message: 'На это время у вас уже есть бронь. Выберите другой слот.',
    };
  }

  if (weeklyBookingsCount >= rules.weeklyBookingLimit) {
    return {
      status: 409,
      code: 'WEEKLY_LIMIT_REACHED',
      message: `За календарную неделю можно забронировать не больше ${rules.weeklyBookingLimit} слотов.`,
    };
  }

  return null;
}

export interface CancellationRuleInput {
  date: string;
  start: string;
  rules: DormRules;
  now: Date;
}

/**
 * Checks the cancellation cutoff for a student. Admins skip this check.
 * Exactly cancelCutoffMinutes before the start is still allowed.
 */
export function checkCancellationRules(input: CancellationRuleInput): RuleViolation | null {
  const { date, start, rules, now } = input;

  const cancelDeadlineMs = wallClockMs(date, start) - rules.cancelCutoffMinutes * MS_IN_MINUTE;

  if (currentWallClockMs(now, rules.timezone) > cancelDeadlineMs) {
    return {
      status: 409,
      code: 'CANCEL_TOO_LATE',
      message: `Отменить бронь можно не позднее чем за ${rules.cancelCutoffMinutes} минут до начала.`,
    };
  }

  return null;
}
