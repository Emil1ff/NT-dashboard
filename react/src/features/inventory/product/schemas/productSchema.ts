import type { TranslationKey } from '@core/i18n/i18n';
import * as z from 'zod';

const MAX_FILE_SIZE = 5_000_000;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createProductSchema(t: Translate) {
  return z.object({
    image: z
      .any()
      .refine((files) => files?.length === 1, t('product.validation.imageRequired'))
      .refine((files) => files?.[0]?.size <= MAX_FILE_SIZE, t('product.validation.imageSize'))
      .refine(
        (files) => ACCEPTED_IMAGE_TYPES.includes(files?.[0]?.type),
        t('product.validation.imageType')
      ),
    name: z.string().min(2, t('product.validation.name')),
    category: z.string().min(1, t('product.validation.category')),
    price: z.number({ message: t('product.validation.price') }),
    description: z.string().min(10, t('product.validation.description'))
  });
}

export type ProductFormValues = {
  image: File[] | undefined;
  name: string;
  category: string;
  price: number | undefined;
  description: string;
};
