import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createCatalogAttributeSchema(
  t: Translate,
  fields: { name: boolean; status: boolean; elements: boolean }
) {
  return z.object({
    name: fields.name ? z.string().trim().min(1, t('catalog.validation.nameRequired')) : z.string(),
    status: z
      .enum(['active', 'inactive', ''])
      .refine((value) => !fields.status || value !== '', t('catalog.validation.statusRequired')),
    elements: z
      .array(
        z.object({
          id: z.string(),
          name: fields.elements
            ? z.string().trim().min(1, t('catalog.validation.elementRequired'))
            : z.string(),
          color: z.string(),
          imageName: z.string().nullable()
        })
      )
      .min(fields.elements ? 1 : 0, t('catalog.validation.elementRequired'))
  });
}

export type CatalogAttributeFormValues = z.infer<ReturnType<typeof createCatalogAttributeSchema>>;
