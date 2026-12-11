import { ApiError } from '../../lib/apiError.js';
import { prisma } from '../../lib/prisma.js';
import { getDateKey, getTimeKey, wallClockMs } from '../../lib/time.js';
import type { MachineDto, MachineStatus } from '../bookings/bookingService.js';
import {
  createCancellationNotifications,
  machineBrokenReason,
} from '../notifications/notificationService.js';

export interface UpdateMachineStatusInput {
  dormId: string;
  machineId: string;
  status: MachineStatus;
  now?: Date;
}

export interface UpdateMachineStatusResult {
  machine: MachineDto;
  cancelledBookings: number;
}

/**
 * Changes a machine status. When a machine becomes broken, its future bookings
 * are cancelled in the same transaction and each affected user gets a notice.
 * Deleted bookings stop counting towards the weekly limit automatically.
 */
export async function updateMachineStatus(
  input: UpdateMachineStatusInput,
): Promise<UpdateMachineStatusResult> {
  const { dormId, machineId, status, now = new Date() } = input;

  const dorm = await prisma.dorm.findUnique({ where: { id: dormId } });

  if (!dorm) {
    throw new ApiError(404, 'NOT_FOUND', 'Общежитие не найдено.');
  }

  const nowWallClock = wallClockMs(getDateKey(now, dorm.timezone), getTimeKey(now, dorm.timezone));

  return prisma.$transaction(async (tx) => {
    const machine = await tx.machine.findFirst({
      where: { id: machineId, dormId },
    });

    if (!machine) {
      throw new ApiError(404, 'NOT_FOUND', 'Машинка не найдена.');
    }

    const updated = await tx.machine.update({
      where: { id: machineId },
      data: { status },
    });

    let cancelledBookings = 0;

    if (status === 'broken') {
      const bookings = await tx.booking.findMany({
        where: { machineId },
        select: { id: true, userId: true, date: true, start: true, end: true },
      });
      const futureBookings = bookings.filter(
        (booking) => wallClockMs(booking.date, booking.start) > nowWallClock,
      );

      if (futureBookings.length > 0) {
        await tx.booking.deleteMany({
          where: { id: { in: futureBookings.map((booking) => booking.id) } },
        });
        await createCancellationNotifications(
          tx,
          futureBookings.map((booking) => ({
            userId: booking.userId,
            type: 'booking_cancelled_machine_broken',
            reason: machineBrokenReason(machine.name),
            machineName: machine.name,
            date: booking.date,
            start: booking.start,
            end: booking.end,
          })),
        );
        cancelledBookings = futureBookings.length;
      }
    }

    return {
      machine: {
        id: updated.id,
        name: updated.name,
        floor: updated.floor,
        status: updated.status === 'broken' ? 'broken' : 'working',
        dormId: updated.dormId,
      },
      cancelledBookings,
    };
  });
}
