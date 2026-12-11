import { z } from 'zod';

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_KEY_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const slotsQuerySchema = z
  .object({
    date: z.string().regex(DATE_KEY_PATTERN, 'Дата должна быть в формате YYYY-MM-DD.'),
  })
  .strict();

export const createBookingSchema = z
  .object({
    machineId: z.string().trim().min(1, 'Укажите машинку.'),
    date: z.string().regex(DATE_KEY_PATTERN, 'Дата должна быть в формате YYYY-MM-DD.'),
    start: z.string().regex(TIME_KEY_PATTERN, 'Время должно быть в формате HH:mm.'),
  })
  .strict();

export const bookingIdParamsSchema = z
  .object({
    id: z.string().trim().min(1, 'Укажите бронь.'),
  })
  .strict();

export const cancelBookingSchema = z
  .object({
    reason: z.string().trim().max(200, 'Причина не длиннее 200 символов.').optional(),
  })
  .strict();

export type CreateBookingBody = z.infer<typeof createBookingSchema>;
