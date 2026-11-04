import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

interface ProductCategoryDefinition {
  value: string;
  labelKey: TranslationKey;
}

interface ProductCategoryOption {
  value: string;
  label: string;
}

const productCategories: ProductCategoryDefinition[] = [
  { value: 'Electronics', labelKey: 'product.category.electronics' },
  { value: 'Furniture', labelKey: 'product.category.furniture' },
  { value: 'Clothing', labelKey: 'product.category.clothing' },
  { value: 'Toys', labelKey: 'product.category.toys' },
  { value: 'Groceries', labelKey: 'product.category.groceries' },
  { value: 'Books', labelKey: 'product.category.books' },
  { value: 'Jewelry', labelKey: 'product.category.jewelry' },
  { value: 'Beauty Products', labelKey: 'product.category.beautyProducts' }
];

export function getProductCategoryOptions(t: Translate): ProductCategoryOption[] {
  return productCategories.map(({ value, labelKey }) => ({ value, label: t(labelKey) }));
}
