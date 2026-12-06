import { z } from 'zod';

const LOGIN_PATTERN = /^[a-z0-9_]+$/i;
const NAME_PATTERN = /^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё\s-]{1,49}$/;
const ROOM_PATTERN = /^\d{1,4}[A-Za-zА-Яа-яЁё]?$/;

export type ContactType = 'phone' | 'telegram' | 'vk';

const contactTypeSchema = z
  .string()
  .refine(
    (value): value is ContactType => value === 'phone' || value === 'telegram' || value === 'vk',
    { message: 'Выберите тип связи: phone, telegram или vk.' },
  );

export const registerSchema = z
  .object({
    login: z
      .string()
      .trim()
      .min(3, 'Логин: 3–20 символов, латиница, цифры и _.')
      .max(20, 'Логин: 3–20 символов, латиница, цифры и _.')
      .regex(LOGIN_PATTERN, 'Логин: 3–20 символов, латиница, цифры и _.')
      .transform((value) => value.toLowerCase()),
    password: z
      .string()
      .min(8, 'Пароль: минимум 8 символов.')
      .max(72, 'Пароль: не больше 72 символов.'),
    firstName: z.string().trim().regex(NAME_PATTERN, 'Имя: 2–50 букв, дефис или пробел.'),
    lastName: z.string().trim().regex(NAME_PATTERN, 'Фамилия: 2–50 букв, дефис или пробел.'),
    room: z
      .string()
      .trim()
      .regex(ROOM_PATTERN, 'Комната: до 4 цифр и необязательная буква, например 314 или 12А.')
      .transform((value) => value.toUpperCase()),
    contactType: contactTypeSchema,
    contactValue: z
      .string()
      .trim()
      .min(3, 'Укажите контакт для связи.')
      .max(100, 'Контакт: не больше 100 символов.'),
  })
  .strict();

export const loginSchema = z
  .object({
    login: z
      .string()
      .trim()
      .min(1, 'Введите логин.')
      .max(50, 'Логин слишком длинный.')
      .transform((value) => value.toLowerCase()),
    password: z.string().min(1, 'Введите пароль.').max(100, 'Пароль слишком длинный.'),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
