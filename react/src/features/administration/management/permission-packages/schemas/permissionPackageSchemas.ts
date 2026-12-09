import { z } from 'zod';

export function packageMetadataSchema(required: string) {
  return z.object({
    key: z
      .string()
      .trim()
      .min(1, required)
      .max(100)
      .regex(/^[a-z0-9_-]+$/),
    name: z.string().trim().min(1, required).max(255),
    description: z.string(),
    status: z.enum(['active', 'inactive']),
    sortOrder: z
      .string()
      .refine(
        (value) => value === '' || (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)))
      )
  });
}

export function packageAssignmentSchema(required: string, invalidDates: string) {
  return z
    .object({
      scope: z.enum(['global', 'user']),
      userId: z.string(),
      status: z.enum(['active', 'inactive']),
      starts: z.string(),
      expires: z.string()
    })
    .superRefine((value, context) => {
      if (value.scope === 'user' && !/^\d+$/.test(value.userId)) {
        context.addIssue({ code: 'custom', path: ['userId'], message: required });
      }
      if (value.starts && value.expires && value.expires < value.starts) {
        context.addIssue({ code: 'custom', path: ['expires'], message: invalidDates });
      }
    });
}
