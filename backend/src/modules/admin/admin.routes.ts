import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { updateMachineSchema } from './admin.schemas.js';
import {
  cancelBooking,
  getAllBookings,
  getMachines,
  isRecordNotFound,
  updateMachine,
} from './admin.service.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/machines', async (_req, res, next) => {
  try {
    res.json(await getMachines());
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/machines/:id', async (req, res, next) => {
  try {
    const input = updateMachineSchema.parse(req.body);
    const machine = await updateMachine(req.params.id, input);
    res.json(machine);
  } catch (error) {
    if (isRecordNotFound(error)) {
      res.status(404).json({
        message: 'Стиральная машина не найдена',
        code: 'machine_not_found',
      });
      return;
    }
    next(error);
  }
});

adminRouter.get('/bookings', async (_req, res, next) => {
  try {
    res.json(await getAllBookings());
  } catch (error) {
    next(error);
  }
});

adminRouter.delete('/bookings/:id', async (req, res, next) => {
  try {
    await cancelBooking(req.params.id);
    res.status(204).send();
  } catch (error) {
    if (isRecordNotFound(error)) {
      res.status(404).json({
        message: 'Бронирование не найдено',
        code: 'booking_not_found',
      });
      return;
    }
    next(error);
  }
});
