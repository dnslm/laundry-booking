// Settings of the only dorm in the MVP. The values mirror docs/api.md and the
// backend dorm row until the dorm settings come from the API.
export const DORM_TIME_ZONE = 'Asia/Yekaterinburg';
export const BOOKING_WINDOW_DAYS = 7;

function readPart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  const value = parts.find((part) => part.type === type)?.value;

  if (!value) {
    throw new Error(`Cannot read ${type} from formatted date`);
  }

  return value;
}

function parseDateKey(dateKey: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    throw new Error(`Invalid date key: ${dateKey}`);
  }

  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatUtcDateKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Calendar date in the dorm time zone, format YYYY-MM-DD. */
export function formatDateKey(date: Date, timeZone = DORM_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  return `${readPart(parts, 'year')}-${readPart(parts, 'month')}-${readPart(parts, 'day')}`;
}

/** Wall-clock time in the dorm time zone, format HH:mm. */
export function formatTimeKey(date: Date, timeZone = DORM_TIME_ZONE): string {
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
  return formatUtcDateKey(new Date(date.getTime() + days * 24 * 60 * 60 * 1000));
}

export function getBookingDayKeys(today = new Date(), timeZone = DORM_TIME_ZONE): string[] {
  const todayKey = formatDateKey(today, timeZone);

  return Array.from({ length: BOOKING_WINDOW_DAYS }, (_, index) => addDays(todayKey, index));
}

export function formatDayLabel(
  dateKey: string,
  today = new Date(),
  timeZone = DORM_TIME_ZONE,
): string {
  const todayKey = formatDateKey(today, timeZone);
  const tomorrowKey = addDays(todayKey, 1);

  if (dateKey === todayKey) {
    return 'Сегодня';
  }

  if (dateKey === tomorrowKey) {
    return 'Завтра';
  }

  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(parseDateKey(dateKey));
}

export function formatLongDate(dateKey: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(parseDateKey(dateKey));
}

/**
 * A slot is past when its local start is not later than the dorm wall clock.
 * Both values are local keys of the dorm time zone, so the browser time zone
 * does not shift the first or last bookable day.
 */
export function isPastSlot(
  dateKey: string,
  start: string,
  now = new Date(),
  timeZone = DORM_TIME_ZONE,
): boolean {
  const slotKey = `${dateKey}T${start}`;
  const nowKey = `${formatDateKey(now, timeZone)}T${formatTimeKey(now, timeZone)}`;

  return slotKey <= nowKey;
}

export function formatTimeRange(start: string, end: string): string {
  return `${start}–${end}`;
}
