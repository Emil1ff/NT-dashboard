import { getServerI18n } from '@core/i18n/serverI18n';
import { ManufacturersPage } from '@features/inventory/product/manufacturers/components/ManufacturersPage';
import { getProductCatalog } from '@services/api/productCatalog/productCatalogApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return {
    title: t('metadata.dashboardTitle', { title: t('product.catalog.manufacturers.title') })
  };
}

export default async function ProductManufacturersPage() {
  return <ManufacturersPage data={await getProductCatalog('manufacturers')} />;
}
