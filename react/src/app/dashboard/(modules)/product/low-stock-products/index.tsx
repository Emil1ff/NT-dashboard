import { getServerI18n } from '@core/i18n/serverI18n';
import { LowStockProductsPage } from '@features/inventory/product/low-stock-products/components/LowStockProductsPage';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.health.lowStock.title') }) };
}

export default function ProductLowStockProductsPage() {
  return <LowStockProductsPage />;
}
