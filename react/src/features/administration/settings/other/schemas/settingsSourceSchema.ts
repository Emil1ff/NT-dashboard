import * as z from 'zod';

export function createSettingsSourceSchema(requiredMessage: string) {
  return z.object({
    name: z.string().trim().min(1, requiredMessage)
  });
}

export type SettingsSourceFormValues = z.infer<ReturnType<typeof createSettingsSourceSchema>>;
