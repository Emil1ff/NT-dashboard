import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createSalesCartSchema(t: Translate) {
  return z.object({
    quantity: z.number().int().min(1, t('sales.validation.product')),
    packageCount: z.number().int().min(1, t('sales.validation.product')),
    price: z.number().positive(t('sales.validation.product')),
    discount: z.number().min(0).max(100)
  });
}

export function createSalesPaymentSchema(t: Translate) {
  return z
    .object({
      total: z.number().min(0),
      paid: z.number().min(0),
      creditSale: z.boolean()
    })
    .refine((value) => value.creditSale || value.paid >= value.total, {
      message: t('sales.validation.payment'),
      path: ['paid']
    });
}
