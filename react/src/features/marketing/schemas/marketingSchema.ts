import { z } from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createCouponSchema(t: Translate) {
  const required = t('marketing.validation.required');
  return z
    .object({
      title: z.string().trim().min(1, required),
      code: z.string().trim().min(1, required),
      discountType: z.enum(['percent', 'amount']),
      discount: z.number().min(0, t('marketing.validation.nonNegative')),
      startDate: z.string().min(1, required),
      endDate: z.string(),
      minimumPurchase: z.number().min(0, t('marketing.validation.nonNegative')),
      banner: z.array(z.instanceof(File)).max(1),
      status: z.enum(['active', 'inactive'])
    })
    .refine((value) => !value.endDate || value.endDate >= value.startDate, {
      path: ['endDate'],
      message: t('marketing.validation.endDate')
    });
}

export function createMarketingCardSchema(t: Translate) {
  return z.object({
    barcode: z.string().trim().min(8, t('marketing.validation.barcode')),
    note: z.string().max(500)
  });
}

export type CouponFormValues = z.infer<ReturnType<typeof createCouponSchema>>;
export type MarketingCardFormValues = z.infer<ReturnType<typeof createMarketingCardSchema>>;
