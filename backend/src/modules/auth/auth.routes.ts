import { Router } from 'express';
import { ApiError } from '../../lib/apiError.js';
import { requireAuth } from '../../middleware/auth.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import { getCurrentUser, login, register } from './auth.service.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const result = await register(input);

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await login(input);

    res.json(result);
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Требуется вход.');
    }

    const user = await getCurrentUser(userId);

    if (!user) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Пользователь не найден.');
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});
