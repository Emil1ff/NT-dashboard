import { z } from 'zod';

export function createLoginSchema(emailMessage: string, passwordMessage: string) {
  return z.object({
    email: z.string().trim().email(emailMessage).max(254),
    password: z.string().min(1, passwordMessage).max(256)
  });
}
