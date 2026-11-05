import { getServerI18n } from '@core/i18n/serverI18n';
import { ProductCatalogPage } from '@features/productCatalog/components/ProductCatalogPage';
import { getProductCatalog } from '@services/api/productCatalog/productCatalogApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.catalog.categories.title') }) };
}

export default async function ProductCategoriesPage() {
  return (
    <ProductCatalogPage
      key='product-categories'
      kind='categories'
      data={await getProductCatalog('categories')}
    />
  );
}
