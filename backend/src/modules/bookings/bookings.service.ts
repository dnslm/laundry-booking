import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import type { CreateBookingInput } from './bookings.schemas.js';

const MAX_WEEKLY_BOOKINGS = 3;
const CANCELLATION_LIMIT_MINUTES = 60;

export class BookingError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
  ) {
    super(message);
    this.name = 'BookingError';
  }
}

function parseDate(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatTime(date: Date): string {
  return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
}

function toTimeDate(time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date(Date.UTC(1970, 0, 1, hours, minutes));
  return date;
}

function addMinutes(time: string, minutes: number): string {
  const [hours, mins] = time.split(':').map(Number);
  const total = hours * 60 + mins + minutes;

  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function getSlotStarts(settings: {
  openTime: string;
  closeTime: string;
  breakStart: string;
  breakEnd: string;
  slotDurationMinutes: number;
}): string[] {
  const starts: string[] = [];

  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const open = toMinutes(settings.openTime);
  const close = toMinutes(settings.closeTime);
  const breakStart = toMinutes(settings.breakStart);
  const breakEnd = toMinutes(settings.breakEnd);

  for (
    let cursor = open;
    cursor + settings.slotDurationMinutes <= close;
    cursor += settings.slotDurationMinutes
  ) {
    const end = cursor + settings.slotDurationMinutes;
    const overlapsBreak = cursor < breakEnd && end > breakStart;

    if (!overlapsBreak) {
      starts.push(
        `${String(Math.floor(cursor / 60)).padStart(2, '0')}:${String(cursor % 60).padStart(2, '0')}`,
      );
    }
  }

  return starts;
}

function isDateInWindow(dateKey: string): boolean {
  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');

  const lastDay = new Date(`${today}T00:00:00Z`);
  lastDay.setUTCDate(lastDay.getUTCDate() + 6);

  return dateKey >= today && dateKey <= lastDay.toISOString().slice(0, 10);
}

function isPastSlot(dateKey: string, start: string): boolean {
  const slotDate = new Date(`${dateKey}T${start}:00`);
  return slotDate.getTime() < Date.now();
}

function getWeekRange(date: Date): { start: Date; end: Date } {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 7);

  return { start, end };
}

function overlaps(
  firstStart: string,
  firstEnd: string,
  secondStart: string,
  secondEnd: string,
): boolean {
  return firstStart < secondEnd && firstEnd > secondStart;
}

function minutesUntil(dateKey: string, time: string): number {
  const date = new Date(`${dateKey}T${time}:00`);
  return (date.getTime() - Date.now()) / 60_000;
}

export async function getMachines() {
  return prisma.machine.findMany({
    orderBy: [{ floor: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      floor: true,
      status: true,
      dormId: true,
    },
  });
}

export async function getSlots(dateKey: string, userId: string) {
  if (!isDateInWindow(dateKey)) {
    return [];
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      dormId: true,
      dorm: {
        select: {
          openTime: true,
          closeTime: true,
          breakStart: true,
          breakEnd: true,
          slotDurationMinutes: true,
        },
      },
    },
  });

  if (!user) {
    throw new BookingError('Пользователь не найден', 404, 'user_not_found');
  }

  const machines = await prisma.machine.findMany({
    where: {
      status: 'working',
      dormId: user.dormId,
    },
    orderBy: [{ floor: 'asc' }, { name: 'asc' }],
  });

  const bookings = await prisma.booking.findMany({
    where: {
      date: parseDate(dateKey),
      machine: {
        status: 'working',
        dormId: user.dormId,
      },
    },
    select: {
      machineId: true,
      userId: true,
      start: true,
    },
  });

  return machines.flatMap((machine) =>
    getSlotStarts(user.dorm).map((start) => {
      const booking = bookings.find(
        (item) => item.machineId === machine.id && formatTime(item.start) === start,
      );

      return {
        machineId: machine.id,
        date: dateKey,
        start,
        end: addMinutes(start, user.dorm.slotDurationMinutes),
        status: !booking ? 'free' : booking.userId === userId ? 'mine' : 'booked',
      };
    }),
  );
}

export async function createBooking(userId: string, input: CreateBookingInput) {
  if (!isDateInWindow(input.date)) {
    throw new BookingError(
      'Дата бронирования должна быть в пределах ближайших 7 дней',
      400,
      'date_out_of_range',
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      dormId: true,
      dorm: {
        select: {
          openTime: true,
          closeTime: true,
          breakStart: true,
          breakEnd: true,
          slotDurationMinutes: true,
        },
      },
    },
  });

  if (!user) {
    throw new BookingError('Пользователь не найден', 404, 'user_not_found');
  }

  const validStarts = getSlotStarts(user.dorm);

  if (!validStarts.includes(input.start) || isPastSlot(input.date, input.start)) {
    throw new BookingError('Выбранное время недоступно', 400, 'invalid_slot');
  }

  if (user.role !== 'student') {
    throw new BookingError('Бронировать могут только студенты', 403, 'booking_forbidden');
  }

  const machine = await prisma.machine.findFirst({
    where: {
      id: input.machineId,
      dormId: user.dormId,
    },
  });

  if (!machine) {
    throw new BookingError('Стиральная машина не найдена', 404, 'machine_not_found');
  }

  if (machine.status !== 'working') {
    throw new BookingError('Эта стиральная машина временно не работает', 409, 'machine_broken');
  }

  const date = parseDate(input.date);
  const start = toTimeDate(input.start);
  const end = toTimeDate(addMinutes(input.start, user.dorm.slotDurationMinutes));
  const week = getWeekRange(date);

  try {
    return await prisma.$transaction(
      async (transaction) => {
        const weeklyBookings = await transaction.booking.count({
          where: {
            userId,
            date: {
              gte: week.start,
              lt: week.end,
            },
          },
        });

        if (weeklyBookings >= MAX_WEEKLY_BOOKINGS) {
          throw new BookingError(
            'Можно создать не более 3 бронирований за календарную неделю',
            409,
            'weekly_limit_reached',
          );
        }

        const existingBookings = await transaction.booking.findMany({
          where: {
            userId,
            date,
          },
          select: { start: true, end: true },
        });

        const hasOverlap = existingBookings.some((booking) =>
          overlaps(
            input.start,
            addMinutes(input.start, user.dorm.slotDurationMinutes),
            formatTime(booking.start),
            formatTime(booking.end),
          ),
        );

        if (hasOverlap) {
          throw new BookingError(
            'У вас уже есть бронирование на это время',
            409,
            'booking_overlap',
          );
        }

        const existingSlot = await transaction.booking.findUnique({
          where: {
            machineId_date_start: {
              machineId: machine.id,
              date,
              start,
            },
          },
        });

        if (existingSlot) {
          throw new BookingError('Это время уже занято', 409, 'slot_unavailable');
        }

        const booking = await transaction.booking.create({
          data: {
            userId,
            machineId: machine.id,
            date,
            start,
            end,
          },
          include: {
            machine: { select: { name: true } },
          },
        });

        return {
          id: booking.id,
          machineId: booking.machineId,
          machineName: booking.machine.name,
          date: formatDate(booking.date),
          start: formatTime(booking.start),
          end: formatTime(booking.end),
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === 'P2002' || error.code === 'P2034')
    ) {
      throw new BookingError(
        'Это время уже занято. Обновите список свободных слотов',
        409,
        'slot_unavailable',
      );
    }

    throw error;
  }
}

export async function getMyBookings(userId: string) {
  const bookings = await prisma.booking.findMany({
    where: {
      userId,
      date: {
        gte: parseDate(
          `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`,
        ),
      },
    },
    orderBy: [{ date: 'asc' }, { start: 'asc' }],
    include: {
      machine: { select: { name: true } },
    },
  });

  return bookings.map((booking) => ({
    id: booking.id,
    machineId: booking.machineId,
    machineName: booking.machine.name,
    date: formatDate(booking.date),
    start: formatTime(booking.start),
    end: formatTime(booking.end),
  }));
}

export async function cancelBooking(id: string, userId: string, isAdmin: boolean) {
  const booking = await prisma.booking.findUnique({
    where: { id },
  });

  if (!booking) {
    throw new BookingError('Бронирование не найдено', 404, 'booking_not_found');
  }

  if (!isAdmin && booking.userId !== userId) {
    throw new BookingError('Нельзя отменить чужое бронирование', 403, 'booking_forbidden');
  }

  if (
    !isAdmin &&
    minutesUntil(formatDate(booking.date), formatTime(booking.start)) < CANCELLATION_LIMIT_MINUTES
  ) {
    throw new BookingError(
      'Отменить бронирование можно не позднее чем за час до начала',
      409,
      'cancellation_deadline_passed',
    );
  }

  await prisma.booking.delete({ where: { id } });
}
