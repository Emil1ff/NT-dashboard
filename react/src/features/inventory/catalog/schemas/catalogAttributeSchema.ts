import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createCatalogAttributeSchema(t: Translate) {
  return z.object({
    name: z.string().trim().min(1, t('catalog.validation.nameRequired')),
    status: z.enum(['active', 'inactive']),
    elements: z
      .array(
        z.object({
          id: z.string(),
          name: z.string().trim().min(1, t('catalog.validation.elementRequired')),
          color: z.string(),
          imageName: z.string().nullable()
        })
      )
      .min(1, t('catalog.validation.elementRequired'))
  });
}

export type CatalogAttributeFormValues = z.infer<ReturnType<typeof createCatalogAttributeSchema>>;
