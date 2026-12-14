import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createManagementFormSchema(
  t: Translate,
  kind: 'roles' | 'stores' | 'salesRepresentatives',
  isEdit: boolean,
  returnCodeWasEnabled = false,
  requireName = true
) {
  return z
    .object({
      code: z.string().trim(),
      name: z
        .string()
        .trim()
        .min(requireName ? 1 : 0, t('customer.validation.required')),
      address: z.string().trim(),
      phone: z.string().trim(),
      manager: z.string().trim(),
      cashier: z.string().trim(),
      warehouse: z.string().trim(),
      status: z.enum(['active', 'inactive']),
      returnCodeRequired: z.boolean(),
      returnCode: z.string().trim(),
      currentPassword: z.string(),
      email: z.union([z.literal(''), z.email(t('customer.validation.email'))]),
      password: z.string(),
      bonusMethod: z.enum(['flat', 'staged']),
      bonusPercent: z.number().min(0).max(100),
      bonusStages: z.string().trim()
    })
    .superRefine((values, context) => {
      if (kind === 'stores') {
        const needsNewReturnCode = values.returnCodeRequired && (!isEdit || !returnCodeWasEnabled);
        const invalidReturnCode = needsNewReturnCode
          ? values.returnCode.length < 4 || values.returnCode.length > 50
          : Boolean(values.returnCode) &&
            (values.returnCode.length < 4 || values.returnCode.length > 50);
        if (invalidReturnCode) {
          context.addIssue({
            code: 'custom',
            path: ['returnCode'],
            message: t('management.validation.returnCodeLength')
          });
        }
        if (isEdit && returnCodeWasEnabled && values.returnCode && !values.currentPassword) {
          context.addIssue({
            code: 'custom',
            path: ['currentPassword'],
            message: t('customer.validation.required')
          });
        }
      }

      if (kind !== 'salesRepresentatives') return;
      if (!values.email) {
        context.addIssue({
          code: 'custom',
          path: ['email'],
          message: t('customer.validation.required')
        });
      }
      if ((!isEdit || values.password) && values.password.length < 8) {
        context.addIssue({
          code: 'custom',
          path: ['password'],
          message: t('user.validation.passwordLength')
        });
      }
      if (values.phone && !/^([0-9\s\-+()]*)$/.test(values.phone)) {
        context.addIssue({
          code: 'custom',
          path: ['phone'],
          message: t('customer.validation.phone')
        });
      }
      if (values.bonusMethod === 'staged' && !validBonusStages(values.bonusStages)) {
        context.addIssue({
          code: 'custom',
          path: ['bonusStages'],
          message: t('management.validation.bonusStages')
        });
      }
    });
}

function validBonusStages(value: string): boolean {
  if (!value.trim()) return false;
  let previousFrom = -1;
  return value.split(',').every((stage) => {
    const match = stage.trim().match(/^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)$/);
    if (!match) return false;
    const from = Number(match[1]);
    const percent = Number(match[2]);
    const valid =
      Number.isFinite(from) &&
      from >= 0 &&
      from > previousFrom &&
      Number.isFinite(percent) &&
      percent >= 0 &&
      percent <= 100;
    previousFrom = from;
    return valid;
  });
}

export type ManagementFormValues = z.infer<ReturnType<typeof createManagementFormSchema>>;
