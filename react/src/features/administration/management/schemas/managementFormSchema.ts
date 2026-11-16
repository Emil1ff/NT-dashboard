import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createManagementFormSchema(t: Translate) {
  return z.object({
    code: z.string().trim(),
    name: z.string().trim().min(1, t('customer.validation.required')),
    address: z.string().trim(),
    phone: z.string().trim(),
    manager: z.string().trim(),
    cashier: z.string().trim(),
    warehouse: z.string().trim(),
    status: z.enum(['active', 'inactive']),
    returnCodeRequired: z.boolean(),
    email: z.union([z.literal(''), z.email(t('customer.validation.email'))]),
    bonusMethod: z.enum(['flat', 'staged']),
    bonusPercent: z.number().min(0).max(100),
    bonusStages: z.string().trim()
  });
}

export type ManagementFormValues = z.infer<ReturnType<typeof createManagementFormSchema>>;
