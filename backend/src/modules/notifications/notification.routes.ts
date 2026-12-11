import { Router } from 'express';
import { ApiError } from '../../lib/apiError.js';
import { requireAuth } from '../../middleware/auth.js';
import { listNotifications, markAllNotificationsRead } from './notificationService.js';

export const notificationRouter = Router();

notificationRouter.use(requireAuth);

notificationRouter.get('/', async (req, res, next) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    res.json(await listNotifications(userId));
  } catch (error) {
    next(error);
  }
});

notificationRouter.patch('/read', async (req, res, next) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    await markAllNotificationsRead(userId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
