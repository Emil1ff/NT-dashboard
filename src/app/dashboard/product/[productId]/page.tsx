import { getProduct } from '@services/api/product/productApi';
import type { Product } from '@services/api/product/productTypes';
import PageContainer from '@core/layout/PageContainer';
import ProductViewPage from '@features/product/components/ProductViewPage';
import { notFound } from 'next/navigation';

export const metadata = {
  title: 'Dashboard : Product View'
};

interface PageProps {
  params: Promise<{ productId: string }>;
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
