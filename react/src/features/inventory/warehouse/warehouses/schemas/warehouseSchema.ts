import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createWarehouseSchema(t: Translate, savedBarcode?: string) {
  const required = z.string().trim().min(1, t('customer.validation.required'));

  return z.object({
    name: required.min(2, t('customer.validation.name')),
    email: z.union([z.literal(''), z.email(t('customer.validation.email'))]),
    phone: z.string().trim(),
    company: z.string().trim(),
    addressLine1: z.string().trim(),
    addressLine2: z.string().trim(),
    stores: z.string().trim(),
    barcode: z
      .string()
      .trim()
      .refine(
        (value) => value === savedBarcode?.trim() || /^\d{6,13}$/.test(value),
        t('warehouse.validation.barcode')
      ),
    priority: required.regex(/^\d+$/, t('warehouse.validation.priority')),
    isMain: z.boolean(),
    status: z.enum(['active', 'inactive'])
  });
}

export type WarehouseFormValues = z.infer<ReturnType<typeof createWarehouseSchema>>;
