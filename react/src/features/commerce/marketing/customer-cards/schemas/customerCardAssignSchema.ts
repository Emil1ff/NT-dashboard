import { z } from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createCustomerCardAssignSchema(t: Translate, editTiers: boolean) {
  return z
    .object({
      customerId: z.string().min(1, t('marketing.cards.assign.customerRequired')),
      bonusMethod: z.enum(['1', '2']),
      bonusPercent: z.number().optional(),
      tierBase: z.number().min(0).max(100).optional(),
      tiers: z.string(),
      note: z.string().max(1000)
    })
    .superRefine((values, context) => {
      const percent = values.bonusPercent ?? 0;
      if (values.bonusMethod === '1' && (percent < 0 || percent > 100)) {
        context.addIssue({
          code: 'custom',
          path: ['bonusPercent'],
          message: t('marketing.cards.assign.percentInvalid')
        });
      }
      if (values.bonusMethod === '2' && editTiers && values.tiers.trim().length === 0) {
        context.addIssue({
          code: 'custom',
          path: ['tiers'],
          message: t('marketing.validation.required')
        });
      }
    });
}

export type CustomerCardAssignFormValues = z.infer<
  ReturnType<typeof createCustomerCardAssignSchema>
>;
