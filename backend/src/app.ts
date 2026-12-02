import cors from 'cors';
import express from 'express';
import { errorHandler } from './middleware/errors.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { bookingsRouter } from './modules/bookings/bookings.routes.js';

export const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api', bookingsRouter);

app.use(errorHandler);
