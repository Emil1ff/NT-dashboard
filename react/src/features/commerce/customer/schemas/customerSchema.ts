import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createCustomerSchema(t: Translate, editing = false) {
  const requiredText = z.string().trim().min(1, t('customer.validation.required'));
  const addressSchema = z.object({
    line1: z.string().trim(),
    line2: z.string().trim(),
    country: z.string().trim(),
    region: z.string().trim(),
    city: z.string().trim(),
    postalCode: z.string().trim(),
    shortAddress: z.string().trim().max(500)
  });

  return z
    .object({
      firstName: requiredText.min(2, t('customer.validation.name')),
      lastName: requiredText.min(2, t('customer.validation.name')),
      email: z.email(t('customer.validation.email')),
      phone: requiredText.min(7, t('customer.validation.phone')),
      password: editing
        ? z.string().refine((value) => value.length === 0 || value.length >= 8, {
            message: t('customer.validation.passwordLength')
          })
        : z.string().min(8, t('customer.validation.passwordLength')),
      confirmPassword: editing ? z.string() : z.string().min(1, t('customer.validation.required')),
      company: z.string().trim(),
      position: z.string().trim(),
      source: z.string().trim(),
      address: addressSchema,
      billingSameAsAddress: z.boolean(),
      billingAddress: addressSchema,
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
    })
    .refine((values) => values.password === values.confirmPassword, {
      path: ['confirmPassword'],
      message: t('customer.validation.passwordMismatch')
    });
}

export type CustomerFormValues = z.infer<ReturnType<typeof createCustomerSchema>>;
