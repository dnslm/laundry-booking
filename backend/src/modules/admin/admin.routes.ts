import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/apiError.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { listMachines } from '../bookings/bookingService.js';
import { updateMachineStatus } from './adminService.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/machines', async (req, res, next) => {
  try {
    const dormId = req.user?.dormId;

    if (!dormId) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    const machines = await listMachines(dormId);
    res.json(machines);
  } catch (error) {
    next(error);
  }
});

const machineStatusSchema = z.object({
  status: z.enum(['working', 'broken']),
});

const machineIdSchema = z.object({
  id: z.string().min(1),
});

adminRouter.get('/bookings', async (req, res, next) => {
  try {
    const dormId = req.user?.dormId;

    if (!dormId) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    const bookings = await prisma.booking.findMany({
      where: {
        machine: { dormId },
      },
      include: {
        user: true,
        machine: true,
      },
      orderBy: [{ date: 'asc' }, { start: 'asc' }],
    });

    res.json(
      bookings.map((booking) => ({
        id: booking.id,
        userId: booking.userId,
        userName: `${booking.user.firstName} ${booking.user.lastName}`,
        room: booking.user.room,
        machineId: booking.machineId,
        machineName: booking.machine.name,
        date: booking.date,
        start: booking.start,
        end: booking.end,
      })),
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/machines/:id', async (req, res, next) => {
  try {
    const { id } = machineIdSchema.parse(req.params);
    const { status } = machineStatusSchema.parse(req.body);
    const dormId = req.user?.dormId;

    if (!dormId) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    const result = await updateMachineStatus({ dormId, machineId: id, status });

    res.json({
      ...result.machine,
      cancelledBookings: result.cancelledBookings,
    });
  } catch (error) {
    next(error);
  }
});
