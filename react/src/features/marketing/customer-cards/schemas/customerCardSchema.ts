import { z } from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createCustomerCardSchema(t: Translate) {
  return z.object({
    barcode: z.string().trim().min(8, t('marketing.validation.barcode')),
    note: z.string().max(500)
  });
}

export type CustomerCardFormValues = z.infer<ReturnType<typeof createCustomerCardSchema>>;
