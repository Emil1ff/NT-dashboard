import { z } from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createGiftCardIssueSchema(t: Translate) {
  return z
    .object({
      customerId: z.string(),
      issueAmount: z
        .number({ error: t('marketing.cards.issue.amountInvalid') })
        .min(0.01, t('marketing.cards.issue.amountInvalid'))
        .optional()
        .refine((amount) => amount !== undefined, t('marketing.cards.issue.amountInvalid')),
      paymentType: z.enum(['cash', 'bank', 'online']),
      paymentDate: z.string(),
      bankAccountNumber: z.string(),
      bankTransactionNumber: z.string(),
      bankDate: z.string(),
      note: z.string().max(1000)
    })
    .superRefine((values, context) => {
      if (values.paymentType === 'bank') {
        for (const field of ['bankAccountNumber', 'bankTransactionNumber', 'bankDate'] as const) {
          if (!values[field].trim()) {
            context.addIssue({
              code: 'custom',
              path: [field],
              message: t('marketing.validation.required')
            });
          }
        }
      }
    });
}

export type GiftCardIssueFormValues = z.infer<ReturnType<typeof createGiftCardIssueSchema>>;
