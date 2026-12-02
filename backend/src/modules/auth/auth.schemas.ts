import { z } from 'zod';

export const registerSchema = z.object({
  login: z.string().trim().min(3).max(30),
  password: z.string().min(8).max(100),
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  room: z.string().trim().min(1).max(20),
  contactType: z.enum(['phone', 'telegram', 'vk']),
  contactValue: z.string().trim().min(3).max(100),
});

export const loginSchema = z.object({
  login: z.string().trim().min(1),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
