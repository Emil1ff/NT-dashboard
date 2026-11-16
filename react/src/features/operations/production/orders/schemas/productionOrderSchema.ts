import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createProductionOrderSchema(t: Translate) {
  return z.object({
    code: z.string().trim(),
    productName: z.string().trim().min(1, t('production.validation.required')),
    sku: z.string().trim(),
    muk: z.string().trim(),
    templateCode: z.string().trim(),
    warehouse: z.string().trim(),
    status: z.literal('draft'),
    planQuantity: z.number().min(0),
    priority: z.string().trim(),
    responsible: z.string().trim(),
    remoteId: z.string().trim(),
    templateRemoteId: z.string().trim(),
    versionRemoteId: z.string().trim(),
    versionCode: z.string().trim(),
    completedQuantity: z.number().min(0),
    unit: z.string().trim(),
    planStart: z.string(),
    planEnd: z.string(),
    notes: z.string().trim()
  });
}

export type ProductionOrderFormValues = z.infer<ReturnType<typeof createProductionOrderSchema>>;
