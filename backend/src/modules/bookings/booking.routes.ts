import { Router } from 'express';
import { ApiError } from '../../lib/apiError.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  bookingIdParamsSchema,
  cancelBookingSchema,
  createBookingSchema,
  slotsQuerySchema,
} from './booking.schemas.js';
import {
  cancelBooking,
  createBooking,
  getSlots,
  listMachines,
  listMyBookings,
} from './bookingService.js';

export const bookingRouter = Router();

bookingRouter.get('/machines', requireAuth, async (req, res, next) => {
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

bookingRouter.get('/slots', requireAuth, async (req, res, next) => {
  try {
    const { date } = slotsQuerySchema.parse(req.query);
    const dormId = req.user?.dormId;
    const userId = req.user?.id;

    if (!dormId || !userId) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    const slots = await getSlots({ dormId, date, userId });
    res.json(slots);
  } catch (error) {
    next(error);
  }
});

bookingRouter.post('/bookings', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    const { machineId, date, start } = createBookingSchema.parse(req.body);
    const dormId = req.user?.dormId;
    const userId = req.user?.id;

    if (!dormId || !userId) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    const booking = await createBooking({ dormId, userId, machineId, date, start });
    res.status(201).json(booking);
  } catch (error) {
    next(error);
  }
});

bookingRouter.delete('/bookings/:id', requireAuth, async (req, res, next) => {
  try {
    const { id } = bookingIdParamsSchema.parse(req.params);
    const { reason } = cancelBookingSchema.parse(req.body ?? {});
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!userId || !role) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    await cancelBooking({ bookingId: id, userId, role, reason });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

bookingRouter.get('/bookings/my', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    const dormId = req.user?.dormId;
    const userId = req.user?.id;

    if (!dormId || !userId) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    const bookings = await listMyBookings({ dormId, userId });
    res.json(bookings);
  } catch (error) {
    next(error);
  }
});
