import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { registerSchema, loginSchema } from './auth.schemas.js';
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
    const user = await getCurrentUser(req.user!.id);

    if (!user) {
      res.status(401).json({
        message: 'Пользователь не найден',
        code: 'invalid_token',
      });
      return;
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
});
