import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createTaskSchema(t: Translate) {
  return z.object({
    title: z.string().trim().min(1, t('kanban.validation.titleRequired')),
    description: z.string().trim()
  });
}

export type TaskFormValues = z.infer<ReturnType<typeof createTaskSchema>>;
