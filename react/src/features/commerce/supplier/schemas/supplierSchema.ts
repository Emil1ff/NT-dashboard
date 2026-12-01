import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createSupplierSchema(t: Translate) {
  const required = z.string().trim().min(1, t('customer.validation.required'));

  return z.object({
    firstName: required.min(2, t('customer.validation.name')),
    lastName: required.min(2, t('customer.validation.name')),
    email: z.union([z.literal(''), z.email(t('customer.validation.email'))]),
    phone: required.min(7, t('customer.validation.phone')),
    company: z.string().trim(),
    position: z.string().trim(),
    addressLine1: z.string().trim(),
    addressLine2: z.string().trim(),
    country: z.string().trim(),
    region: z.string().trim(),
    city: z.string().trim(),
    postalCode: z.string().trim(),
    shortAddress: z.string().trim().max(500),
    avatar: z
      .array(z.custom<File>())
      .max(1, t('user.validation.avatar'))
      .refine(
        (files) =>
          files.every(
            (file) => file.size <= 300 * 1024 && ['image/png', 'image/jpeg'].includes(file.type)
          ),
        t('user.validation.avatar')
      ),
    status: z.enum(['active', 'inactive'])
  });
}

export type SupplierFormValues = z.infer<ReturnType<typeof createSupplierSchema>>;
