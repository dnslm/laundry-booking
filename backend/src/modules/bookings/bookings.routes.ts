import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { createBookingSchema, slotsQuerySchema } from './bookings.schemas.js';
import {
  cancelBooking,
  createBooking,
  getMachines,
  getMyBookings,
  getSlots,
} from './bookings.service.js';

export const bookingsRouter = Router();

bookingsRouter.use(requireAuth);

bookingsRouter.get('/machines', async (_req, res, next) => {
  try {
    res.json(await getMachines());
  } catch (error) {
    next(error);
  }
});

bookingsRouter.get('/slots', async (req, res, next) => {
  try {
    const { date } = slotsQuerySchema.parse(req.query);
    const slots = await getSlots(date, req.user!.id);
    res.json(slots);
  } catch (error) {
    next(error);
  }
});

bookingsRouter.post('/bookings', async (req, res, next) => {
  try {
    const input = createBookingSchema.parse(req.body);
    const booking = await createBooking(req.user!.id, input);
    res.status(201).json(booking);
  } catch (error) {
    next(error);
  }
});

bookingsRouter.get('/bookings/my', async (req, res, next) => {
  try {
    res.json(await getMyBookings(req.user!.id));
  } catch (error) {
    next(error);
  }
});

bookingsRouter.delete('/bookings/:id', async (req, res, next) => {
  try {
    await cancelBooking(req.params.id, req.user!.id, req.user!.role === 'admin');
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
