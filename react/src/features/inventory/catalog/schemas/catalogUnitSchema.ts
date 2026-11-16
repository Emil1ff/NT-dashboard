import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createCatalogUnitSchema(t: Translate) {
  return z.object({
    name: z.string().trim().min(1, t('catalog.validation.nameRequired'))
  });
}

export type CatalogUnitFormValues = z.infer<ReturnType<typeof createCatalogUnitSchema>>;
