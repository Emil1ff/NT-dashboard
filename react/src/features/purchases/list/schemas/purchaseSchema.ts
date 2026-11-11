import { z } from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createPurchaseSchema(t: Translate) {
  const required = t('purchase.validation.required');
  return z.object({
    supplierId: z.string().min(1, required),
    warehouse: z.string().min(1, required),
    date: z.string().min(1, required),
    company: z.string(),
    addressLine1: z.string(),
    addressLine2: z.string(),
    country: z.string(),
    region: z.string(),
    city: z.string(),
    postalCode: z.string(),
    shortAddress: z.string(),
    note: z.string(),
    purchaseType: z.enum(['full', 'partial'])
  });
}

export type PurchaseFormValues = z.infer<ReturnType<typeof createPurchaseSchema>>;
