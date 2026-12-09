import { z } from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

export function createSalesRepresentativeSchema(t: (key: TranslationKey) => string) {
  const percent = z.number().min(0).max(100).optional();
  return z
    .object({
      name: z.string().trim().min(1, t('customer.validation.required')).max(100).optional(),
      email: z.union([z.literal(''), z.email()]).optional(),
      method: z.enum(['1', '2']).optional(),
      percent,
      base: percent,
      tiers: z
        .array(
          z.object({
            min: z.number().min(0).optional(),
            max: z.number().min(0).optional(),
            percent
          })
        )
        .optional()
    })
    .superRefine((values, context) => {
      if (values.method === '2' && values.tiers?.length === 0) {
        context.addIssue({
          code: 'custom',
          path: ['tiers'],
          message: t('customer.validation.required')
        });
      }
    });
}

export type SalesRepresentativeFormValues = z.infer<
  ReturnType<typeof createSalesRepresentativeSchema>
>;

export function createBonusPaymentSchema(t: (key: TranslationKey) => string) {
  return z.object({
    amount: z
      .number()
      .positive()
      .optional()
      .refine((amount) => amount !== undefined, t('customer.validation.required')),
    date: z.iso.date(),
    method: z.enum(['cash', 'card', 'bank']),
    warehouse: z.string(),
    reference: z.string().max(255),
    note: z.string().max(2000)
  });
}

export function createCancelBonusPaymentSchema(t: (key: TranslationKey) => string) {
  return z.object({
    note: z.string().trim().min(1, t('customer.validation.required')).max(2000)
  });
}

export type BonusPaymentFormValues = z.input<ReturnType<typeof createBonusPaymentSchema>>;

export const representativeHistoryFilterSchema = z.object({
  date_from: z.union([z.literal(''), z.iso.date()]),
  date_to: z.union([z.literal(''), z.iso.date()]),
  warehouse_id: z.string()
});
