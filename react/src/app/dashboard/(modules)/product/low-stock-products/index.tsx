import { getServerI18n } from '@core/i18n/serverI18n';
import { LowStockProductsPage } from '@features/inventory/product/low-stock-products/components/LowStockProductsPage';
import { ProductProvider } from '@features/inventory/product/providers/ProductProvider';
import { getProducts } from '@services/api/product/productApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.health.lowStock.title') }) };
}

export default async function ProductLowStockProductsPage() {
  const filters = { page: 1, limit: 100 };
  const data = await getProducts(filters);
  return (
    <ProductProvider filters={filters} data={data}>
      <LowStockProductsPage />
    </ProductProvider>
  );
}
