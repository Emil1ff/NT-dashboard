import { z } from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createOrderedSaleDraftSchema(t: Translate) {
  const numeric = (minimum: number) =>
    z
      .string()
      .refine(
        (value) => Number.isFinite(Number(value)) && Number(value) >= minimum,
        t('marketing.validation.nonNegative')
      );
  return z.object({
    warehouseId: z.string().min(1, t('marketing.validation.required')),
    customerId: z.string(),
    items: z
      .array(
        z.object({
          name: z.string().trim().min(1, t('marketing.validation.required')),
          quantity: numeric(Number.EPSILON),
          price: numeric(0),
          source: z.record(z.string(), z.unknown()).optional()
        })
      )
      .min(1, t('marketing.validation.required')),
    paymentType: z.enum(['cash', 'bank', 'online']),
    plannedPayment: numeric(0),
    notes: z.string().max(1000)
  });
}

export type OrderedSaleDraftFormValues = z.infer<ReturnType<typeof createOrderedSaleDraftSchema>>;
