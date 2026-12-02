import { z } from 'zod';

export const updateMachineSchema = z.object({
  status: z.enum(['working', 'broken']),
});

export type UpdateMachineInput = z.infer<typeof updateMachineSchema>;
