import { Prisma } from '@prisma/client';
import { ApiError } from '../../lib/apiError.js';
import { prisma } from '../../lib/prisma.js';
import { buildSlotRanges } from '../../lib/slots.js';
import type { DormRules } from '../../lib/slots.js';
import type { UserRole } from '../../lib/roles.js';
import {
  getDateKey,
  getTimeKey,
  getWeekRange,
  isValidDateKey,
  isValidTimeKey,
  wallClockMs,
} from '../../lib/time.js';
import {
  ADMIN_CANCELLATION_REASON,
  createCancellationNotifications,
} from '../notifications/notificationService.js';
import { checkBookingRules, checkCancellationRules } from '../rules/bookingRules.js';

export type { UserRole };
export type MachineStatus = 'working' | 'broken';
export type SlotStatus = 'free' | 'booked' | 'mine' | 'broken';

export interface MachineDto {
  id: string;
  name: string;
  floor: number;
  status: MachineStatus;
  dormId: string;
}

export interface SlotDto {
  machineId: string;
  date: string;
  start: string;
  end: string;
  status: SlotStatus;
}

export interface BookingDto {
  id: string;
  machineId: string;
  machineName: string;
  date: string;
  start: string;
  end: string;
}

/** A booking rule or lookup failure returned by the API error handler. */
export class BookingError extends ApiError {
  constructor(status: number, code: string, message: string) {
    super(status, code, message);
    this.name = 'BookingError';
  }
}

const TRANSACTION_ATTEMPTS = 3;

function isKnownPrismaError(
  error: unknown,
  code: string,
): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

function uniqueTargetDescription(error: Prisma.PrismaClientKnownRequestError): string {
  const target = error.meta?.target;
  const targetText = Array.isArray(target) ? target.join(',') : String(target ?? '');

  return `${targetText} ${error.message}`;
}

function toCreateBookingError(error: unknown): unknown {
  if (!isKnownPrismaError(error, 'P2002')) {
    return error;
  }

  if (uniqueTargetDescription(error).includes('userId')) {
    return new BookingError(
      409,
      'BOOKING_OVERLAP',
      'На это время у вас уже есть бронь. Выберите другой слот.',
    );
  }

  return new BookingError(409, 'SLOT_TAKEN', 'Слот уже занят.');
}

/**
 * SQLite can reject a concurrent transaction with P2034 instead of letting
 * both reads through. A retry re-reads the counters and returns a normal
 * booking rule violation.
 */
async function runInTransactionWithRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (attempt < TRANSACTION_ATTEMPTS && isKnownPrismaError(error, 'P2034')) {
        continue;
      }

      throw error;
    }
  }
}

function toDormRules(dorm: {
  timezone: string;
  openTime: string;
  closeTime: string;
  breakStart: string;
  breakEnd: string;
  slotDurationMinutes: number;
  bookingWindowDays: number;
  weeklyBookingLimit: number;
  cancelCutoffMinutes: number;
}): DormRules {
  return {
    timezone: dorm.timezone,
    openTime: dorm.openTime,
    closeTime: dorm.closeTime,
    breakStart: dorm.breakStart,
    breakEnd: dorm.breakEnd,
    slotDurationMinutes: dorm.slotDurationMinutes,
    bookingWindowDays: dorm.bookingWindowDays,
    weeklyBookingLimit: dorm.weeklyBookingLimit,
    cancelCutoffMinutes: dorm.cancelCutoffMinutes,
  };
}

async function loadDormRules(dormId: string): Promise<DormRules> {
  const dorm = await prisma.dorm.findUnique({ where: { id: dormId } });

  if (!dorm) {
    throw new BookingError(404, 'NOT_FOUND', 'Общежитие не найдено.');
  }

  return toDormRules(dorm);
}

function normalizeMachineStatus(status: string): MachineStatus {
  return status === 'broken' ? 'broken' : 'working';
}

function toBookingDto(
  booking: { id: string; machineId: string; date: string; start: string; end: string },
  machineName: string,
): BookingDto {
  return {
    id: booking.id,
    machineId: booking.machineId,
    machineName,
    date: booking.date,
    start: booking.start,
    end: booking.end,
  };
}

function currentWallClockMs(now: Date, timeZone: string): number {
  return wallClockMs(getDateKey(now, timeZone), getTimeKey(now, timeZone));
}

export async function listMachines(dormId: string): Promise<MachineDto[]> {
  const machines = await prisma.machine.findMany({
    where: { dormId },
    orderBy: [{ floor: 'asc' }, { name: 'asc' }],
  });

  return machines.map((machine) => ({
    id: machine.id,
    name: machine.name,
    floor: machine.floor,
    status: normalizeMachineStatus(machine.status),
    dormId: machine.dormId,
  }));
}

export interface GetSlotsInput {
  dormId: string;
  date: string;
  userId: string;
}

/**
 * Builds the slot grid for one day. Broken machines keep their row so the grid
 * can explain why the machine cannot be booked. Slot status is computed from
 * the current user's bookings, so the server decides which slots are "mine".
 */
export async function getSlots(input: GetSlotsInput): Promise<SlotDto[]> {
  const { dormId, date, userId } = input;

  if (!isValidDateKey(date)) {
    throw new BookingError(400, 'VALIDATION_ERROR', 'Неверный формат даты.');
  }

  const rules = await loadDormRules(dormId);
  const machines = await prisma.machine.findMany({
    where: { dormId },
    orderBy: [{ floor: 'asc' }, { name: 'asc' }],
  });

  const bookings = await prisma.booking.findMany({
    where: {
      date,
      machineId: { in: machines.map((machine) => machine.id) },
    },
    select: { machineId: true, start: true, userId: true },
  });

  const bookingsBySlot = new Map(
    bookings.map((booking) => [`${booking.machineId}|${booking.start}`, booking]),
  );
  const ranges = buildSlotRanges(rules);
  const slots: SlotDto[] = [];

  for (const machine of machines) {
    for (const range of ranges) {
      const booking = bookingsBySlot.get(`${machine.id}|${range.start}`);
      const status: SlotStatus =
        machine.status === 'broken'
          ? 'broken'
          : booking
            ? booking.userId === userId
              ? 'mine'
              : 'booked'
            : 'free';

      slots.push({
        machineId: machine.id,
        date,
        start: range.start,
        end: range.end,
        status,
      });
    }
  }

  return slots;
}

export interface CreateBookingInput {
  dormId: string;
  userId: string;
  machineId: string;
  date: string;
  start: string;
  now?: Date;
}

/**
 * Creates a booking inside a transaction. The database unique constraint
 * on (machineId, date, start) is the last line of defence against two
 * users booking the same slot at the same moment.
 */
export async function createBooking(input: CreateBookingInput): Promise<BookingDto> {
  const { dormId, userId, machineId, date, start, now = new Date() } = input;

  if (!isValidDateKey(date)) {
    throw new BookingError(400, 'VALIDATION_ERROR', 'Неверный формат даты.');
  }

  if (!isValidTimeKey(start)) {
    throw new BookingError(400, 'VALIDATION_ERROR', 'Неверный формат времени.');
  }

  const rules = await loadDormRules(dormId);
  const range = buildSlotRanges(rules).find((slot) => slot.start === start);

  if (!range) {
    throw new BookingError(400, 'VALIDATION_ERROR', 'Такого слота нет в расписании.');
  }

  try {
    const created = await runInTransactionWithRetry(() =>
      prisma.$transaction(async (tx) => {
        // Re-check the machine inside the transaction so switching it to broken
        // cannot race with a new booking.
        const machine = await tx.machine.findUnique({ where: { id: machineId } });

        if (!machine || machine.dormId !== dormId || machine.status !== 'working') {
          throw new BookingError(404, 'MACHINE_UNAVAILABLE', 'Машинка недоступна для брони.');
        }

        const week = getWeekRange(date);
        const weeklyBookingsCount = await tx.booking.count({
          where: { userId, date: { gte: week.start, lte: week.end } },
        });

        // Two bookings of one user at the same time, even on different machines,
        // are forbidden. Cancelled bookings are deleted, so the count is active only.
        const sameTimeBookingsCount = await tx.booking.count({
          where: { userId, date, start },
        });

        const violation = checkBookingRules({
          date,
          start,
          rules,
          now,
          weeklyBookingsCount,
          sameTimeBookingsCount,
        });

        if (violation) {
          throw new BookingError(violation.status, violation.code, violation.message);
        }

        const booking = await tx.booking.create({
          data: {
            userId,
            machineId,
            date,
            start,
            end: range.end,
          },
        });

        return { booking, machineName: machine.name };
      }),
    );

    return toBookingDto(created.booking, created.machineName);
  } catch (error) {
    throw toCreateBookingError(error);
  }
}

export interface CancelBookingInput {
  bookingId: string;
  userId: string;
  role: UserRole;
  reason?: string;
  now?: Date;
}

/**
 * Cancels a booking. A student may cancel only their own booking and only
 * before the cutoff; an admin may cancel any booking at any time.
 */
export async function cancelBooking(input: CancelBookingInput): Promise<void> {
  const { bookingId, userId, role, reason, now = new Date() } = input;

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { machine: true },
  });

  if (!booking) {
    throw new BookingError(404, 'NOT_FOUND', 'Бронь не найдена.');
  }

  if (role !== 'admin' && booking.userId !== userId) {
    throw new BookingError(403, 'FORBIDDEN', 'Нельзя отменить чужую бронь.');
  }

  if (role !== 'admin') {
    const rules = await loadDormRules(booking.machine.dormId);
    const violation = checkCancellationRules({
      date: booking.date,
      start: booking.start,
      rules,
      now,
    });

    if (violation) {
      throw new BookingError(violation.status, violation.code, violation.message);
    }
  }

  try {
    if (role === 'admin') {
      await prisma.$transaction(async (tx) => {
        await tx.booking.delete({ where: { id: bookingId } });
        await createCancellationNotifications(tx, [
          {
            userId: booking.userId,
            type: 'booking_cancelled_by_admin',
            reason: reason?.trim() || ADMIN_CANCELLATION_REASON,
            machineName: booking.machine.name,
            date: booking.date,
            start: booking.start,
            end: booking.end,
          },
        ]);
      });
      return;
    }

    await prisma.booking.delete({ where: { id: bookingId } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new BookingError(404, 'NOT_FOUND', 'Бронь не найдена.');
    }

    throw error;
  }
}

export interface ListMyBookingsInput {
  dormId: string;
  userId: string;
  now?: Date;
}

/** Active bookings only: slots that have not started yet, sorted by time. */
export async function listMyBookings(input: ListMyBookingsInput): Promise<BookingDto[]> {
  const { dormId, userId, now = new Date() } = input;

  const rules = await loadDormRules(dormId);
  const nowWallClock = currentWallClockMs(now, rules.timezone);

  const bookings = await prisma.booking.findMany({
    where: { userId, machine: { dormId } },
    include: { machine: { select: { name: true } } },
  });

  return bookings
    .filter((booking) => wallClockMs(booking.date, booking.start) > nowWallClock)
    .sort((left, right) =>
      `${left.date}T${left.start}`.localeCompare(`${right.date}T${right.start}`),
    )
    .map((booking) => toBookingDto(booking, booking.machine.name));
}
