import type { TranslationKey } from '@core/i18n/i18n';
import { z } from 'zod';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createUserSchema(t: Translate, isEditing = false) {
  const numberField = z.number({ error: t('user.validation.number') });
  const percentageField = numberField
    .min(0, t('user.validation.percentageRange'))
    .max(100, t('user.validation.percentageRange'));

  return z
    .object({
      first_name: z.string().trim().min(1, t('user.validation.nameRequired')),
      last_name: z.string(),
      email: z.string().trim().email(t('user.validation.email')),
      phone: z.string(),
      password: z
        .string()
        .refine(
          (value) => (isEditing && !value) || value.length >= 8,
          t('user.validation.passwordLength')
        ),
      confirmPassword: z.string(),
      role: z.string().min(1, t('user.validation.roleRequired')),
      branchIds: z.array(z.string()),
      status: z.enum(['active', 'inactive'], {
        error: t('customer.validation.required')
      }),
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
      bonusMethod: z.enum(['fixed', 'tiered'], {
        error: t('customer.validation.required')
      }),
      bonusPercent: percentageField,
      bonusTiers: z
        .array(
          z.object({
            from: numberField.min(0, t('user.validation.nonNegative')),
            percent: percentageField
          })
        )
        .min(1, t('user.validation.tierRequired'))
    })
    .refine((value) => value.password === value.confirmPassword, {
      message: t('user.validation.passwordMismatch'),
      path: ['confirmPassword']
    })
    .refine(
      (value) =>
        value.bonusMethod !== 'tiered' ||
        value.bonusTiers.every((tier, index) => {
          const previousTier = value.bonusTiers[index - 1];
          return index === 0 || (previousTier !== undefined && tier.from > previousTier.from);
        }),
      { message: t('user.validation.tiersAscending'), path: ['bonusTiers'] }
    );
}

export type UserFormValues = z.infer<ReturnType<typeof createUserSchema>>;
