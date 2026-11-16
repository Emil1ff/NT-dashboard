import { getServerI18n } from '@core/i18n/serverI18n';
import { DefectiveProductsPage } from '@features/inventory/product/defective-products/components/DefectiveProductsPage';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.health.defective.title') }) };
}

export default function ProductDefectiveProductsPage() {
  return <DefectiveProductsPage />;
}
