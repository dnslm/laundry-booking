import { adminRouter } from './modules/admin/admin.routes.js';
import cors from 'cors';
import express from 'express';
import { errorHandler } from './middleware/errors.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { bookingRouter } from './modules/bookings/booking.routes.js';
import { notificationRouter } from './modules/notifications/notification.routes.js';

export const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api', bookingRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/admin', adminRouter);

app.use(errorHandler);
