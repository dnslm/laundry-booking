const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_KEY_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MINUTES_IN_DAY = 24 * 60;
const MS_IN_MINUTE = 60_000;
const MS_IN_DAY = 24 * 60 * 60 * 1000;

/**
 * Parses a calendar date key "YYYY-MM-DD" into a UTC-based moment.
 * The result is only used for calendar arithmetic, never for time zones.
 */
function parseDateKey(dateKey: string): Date {
  if (!DATE_KEY_PATTERN.test(dateKey)) {
    throw new Error(`Invalid date key: ${dateKey}`);
  }

  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (formatUtcDateKey(date) !== dateKey) {
    throw new Error(`Invalid calendar date: ${dateKey}`);
  }

  return date;
}

function formatUtcDateKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readPart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  const value = parts.find((part) => part.type === type)?.value;

  if (!value) {
    throw new Error(`Cannot read ${type} from formatted date`);
  }

  return value;
}

export function isValidDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) {
    return false;
  }

  try {
    parseDateKey(value);
    return true;
  } catch {
    return false;
  }
}

export function isValidTimeKey(value: string): boolean {
  return TIME_KEY_PATTERN.test(value);
}

/** Local calendar date in the dorm time zone, format YYYY-MM-DD. */
export function getDateKey(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  return `${readPart(parts, 'year')}-${readPart(parts, 'month')}-${readPart(parts, 'day')}`;
}

/** Local time in the dorm time zone, format HH:mm. */
export function getTimeKey(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  return `${readPart(parts, 'hour')}:${readPart(parts, 'minute')}`;
}

/** Adds whole days to a calendar date key, ignoring time zones. */
export function addDays(dateKey: string, days: number): string {
  const date = parseDateKey(dateKey);
  return formatUtcDateKey(new Date(date.getTime() + days * MS_IN_DAY));
}

/** Monday and Sunday of the calendar week that contains the date key. */
export function getWeekRange(dateKey: string): { start: string; end: string } {
  const date = parseDateKey(dateKey);
  const mondayOffset = (date.getUTCDay() + 6) % 7;

  return {
    start: addDays(dateKey, -mondayOffset),
    end: addDays(dateKey, 6 - mondayOffset),
  };
}

/** Splits a "HH:mm" time key into minutes since midnight. */
export function toMinutes(timeKey: string): number {
  if (!isValidTimeKey(timeKey)) {
    throw new Error(`Invalid time key: ${timeKey}`);
  }

  const [hours, minutes] = timeKey.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Formats minutes since midnight as "HH:mm". */
export function formatMinutes(totalMinutes: number): string {
  if (!Number.isInteger(totalMinutes) || totalMinutes < 0 || totalMinutes >= MINUTES_IN_DAY) {
    throw new Error(`Invalid minutes of day: ${totalMinutes}`);
  }

  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function addMinutes(timeKey: string, minutes: number): string {
  return formatMinutes(toMinutes(timeKey) + minutes);
}

/**
 * Wall-clock moment of a local dorm date and time as UTC milliseconds.
 * Used only to compare local values with each other inside one time zone.
 */
export function wallClockMs(dateKey: string, timeKey: string): number {
  const date = parseDateKey(dateKey);
  return date.getTime() + toMinutes(timeKey) * MS_IN_MINUTE;
}
