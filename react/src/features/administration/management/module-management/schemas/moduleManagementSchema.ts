import { z } from 'zod';

export const modulePriceSchema = z.object({
  price: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' ||
        (/^\d{1,7}(?:[.,]\d{1,2})?$/.test(value) && Number(value.replace(',', '.')) <= 9999999.99)
    ),
  currency: z.string().trim().min(1).max(8),
  billing_period: z.enum(['monthly', 'yearly', 'one_time']),
  is_sellable: z.boolean(),
  summary: z.string().max(255),
  description: z.string().max(5000)
});

export function activationSchema(reasonRequired: boolean, reasonMessage: string) {
  return z.object({
    reason: z
      .string()
      .trim()
      .min(reasonRequired ? 1 : 0, reasonMessage)
      .max(1000)
  });
}

export function requestReviewSchema(required: string) {
  return z
    .object({
      status: z.enum(['contacted', 'payment_confirmed', 'approved', 'rejected']),
      validity: z.enum(['months', 'date', 'unlimited']),
      months: z.string(),
      expiresAt: z.string(),
      reason: z.string().trim().max(1000)
    })
    .superRefine((value, context) => {
      if (value.status === 'rejected' && !value.reason) {
        context.addIssue({ code: 'custom', path: ['reason'], message: required });
      }
      if (value.status === 'approved') {
        if (
          value.validity === 'months' &&
          (!/^\d{1,2}$/.test(value.months) || Number(value.months) < 1 || Number(value.months) > 60)
        ) {
          context.addIssue({ code: 'custom', path: ['months'], message: required });
        }
        if (value.validity === 'date' && !z.iso.date().safeParse(value.expiresAt).success) {
          context.addIssue({ code: 'custom', path: ['expiresAt'], message: required });
        }
      }
    });
}
