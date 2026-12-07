import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createProductCatalogSchema(t: Translate, requireName = true) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(requireName ? 1 : 0, t('customer.validation.required')),
    parent: z.string(),
    description: z.string().trim(),
    image: z.array(z.custom<File>()).max(1),
    status: z.enum(['active', 'inactive'])
  });
}

export type ProductCatalogFormValues = z.infer<ReturnType<typeof createProductCatalogSchema>>;
