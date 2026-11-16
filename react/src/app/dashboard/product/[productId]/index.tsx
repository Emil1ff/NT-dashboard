import { getProduct } from '@services/api/product/productApi';
import type { Product } from '@services/api/product/productTypes';
import PageContainer from '@core/layout/PageContainer';
import ProductViewPage from '@features/inventory/product/components/ProductViewPage';
import { notFound } from 'next/navigation';
import { getServerI18n } from '@core/i18n/serverI18n';

interface PageProps {
  params: Promise<{ productId: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { productId } = await params;
  const { t } = await getServerI18n();
  const title = t(productId === 'new' ? 'product.form.createTitle' : 'product.form.editTitle');
  return { title: t('metadata.dashboardTitle', { title }) };
}

export default async function Page({ params }: PageProps) {
  const { productId } = await params;
  let product: Product | null = null;

  if (productId !== 'new') {
    const response = await getProduct(Number(productId));
    if (!response.success || !response.product) notFound();
    product = response.product;
  }

  return (
    <PageContainer>
      <div className='flex-1 space-y-4'>
        <ProductViewPage productId={productId} product={product} />
      </div>
    </PageContainer>
  );
}
