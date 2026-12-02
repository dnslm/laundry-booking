import { z } from 'zod';

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Дата должна быть в формате YYYY-MM-DD')
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, 'Указана несуществующая дата');

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Время должно быть в формате HH:mm');

export const slotsQuerySchema = z.object({
  date: dateSchema,
});

export const createBookingSchema = z.object({
  machineId: z.string().min(1),
  date: dateSchema,
  start: timeSchema,
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
