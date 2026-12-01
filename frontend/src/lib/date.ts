// Temporary UI setting until dorm settings come from the API.
export const BOOKING_WINDOW_DAYS = 7;

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function getBookingDayKeys(today = new Date()): string[] {
  return Array.from({ length: BOOKING_WINDOW_DAYS }, (_, index) =>
    formatDateKey(addDays(today, index)),
  );
}

export function formatDayLabel(dateKey: string, today = new Date()): string {
  const todayKey = formatDateKey(today);
  const tomorrowKey = formatDateKey(addDays(today, 1));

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
  }).format(new Date(`${dateKey}T00:00:00`));
}

export function formatLongDate(dateKey: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${dateKey}T00:00:00`));
}

export function isPastSlot(dateKey: string, start: string): boolean {
  return new Date(`${dateKey}T${start}:00`).getTime() < Date.now();
}

export function formatTimeRange(start: string, end: string): string {
  return `${start}–${end}`;
}
