import { getServerI18n } from '@core/i18n/serverI18n';
import { BrandsPage } from '@features/inventory/product/brands/components/BrandsPage';
import { getProductCatalog } from '@services/api/productCatalog/productCatalogApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.catalog.brands.title') }) };
}

export default async function ProductBrandsPage() {
  return <BrandsPage data={await getProductCatalog('brands')} />;
}
