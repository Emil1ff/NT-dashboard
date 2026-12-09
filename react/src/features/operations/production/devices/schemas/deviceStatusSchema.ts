import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

export function createDeviceStatusSchema(t: (key: TranslationKey) => string) {
  return z.object({
    status: z.string().trim().min(1, t('production.validation.required')).max(50)
  });
}
