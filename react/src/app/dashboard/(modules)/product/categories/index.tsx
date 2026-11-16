import { getServerI18n } from '@core/i18n/serverI18n';
import { CategoriesPage } from '@features/inventory/product/categories/components/CategoriesPage';
import { getProductCatalog } from '@services/api/productCatalog/productCatalogApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.catalog.categories.title') }) };
}

export default async function ProductCategoriesPage() {
  return <CategoriesPage data={await getProductCatalog('categories')} />;
}
