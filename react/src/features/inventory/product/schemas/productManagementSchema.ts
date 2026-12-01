import * as z from 'zod';
import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createProductManagementSchema(_t: Translate) {
  return z.object({
    image: z.array(z.custom<File>()).max(1),
    name: z.string().trim(),
    muk: z.string().trim(),
    sku: z.string().trim(),
    barcode: z.string().trim(),
    category: z.string().trim(),
    brand: z.string().trim(),
    manufacturer: z.string().trim(),
    model: z.string().trim(),
    salesType: z.enum(['piece', 'weight_unit', 'measurement_unit']),
    packageCount: z.number().min(1),
    weight: z.number().min(0),
    weightUnit: z.string().trim(),
    dimensionLength: z.number().min(0),
    dimensionWidth: z.number().min(0),
    dimensionDepth: z.number().min(0),
    stockQuantity: z.number().min(0),
    measure: z.string().trim(),
    salePrice: z.number().min(0),
    purchasePrice: z.number().min(0),
    alertQuantity: z.number().min(0),
    vatMode: z.enum(['included', 'excluded']),
    taxRate: z.number().min(0),
    notes: z.string().trim(),
    description: z.string().trim(),
    status: z.enum(['active', 'inactive']),
    availability: z.enum(['customer', 'warehouse', 'both']),
    variant: z.boolean(),
    batch: z.boolean(),
    partial: z.boolean()
  });
}

export type ProductManagementFormValues = z.infer<ReturnType<typeof createProductManagementSchema>>;
