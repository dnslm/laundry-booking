import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import type { UpdateMachineInput } from './admin.schemas.js';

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

export async function updateMachine(id: string, input: UpdateMachineInput) {
  return prisma.machine.update({
    where: { id },
    data: { status: input.status },
    select: {
      id: true,
      name: true,
      floor: true,
      status: true,
      dormId: true,
    },
  });
}

export async function getAllBookings() {
  const bookings = await prisma.booking.findMany({
    orderBy: [{ date: 'asc' }, { start: 'asc' }],
    select: {
      id: true,
      userId: true,
      machineId: true,
      date: true,
      start: true,
      end: true,
      user: {
        select: {
          firstName: true,
          lastName: true,
          room: true,
        },
      },
      machine: {
        select: {
          name: true,
        },
      },
    },
  });

  return bookings.map((booking) => ({
    id: booking.id,
    userId: booking.userId,
    machineId: booking.machineId,
    machineName: booking.machine.name,
    date: booking.date.toISOString().slice(0, 10),
    start: booking.start.toISOString().slice(11, 16),
    end: booking.end.toISOString().slice(11, 16),
    userName: `${booking.user.firstName} ${booking.user.lastName}`,
    room: booking.user.room,
  }));
}

export async function cancelBooking(id: string) {
  return prisma.booking.delete({
    where: { id },
  });
}

export function isRecordNotFound(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}
