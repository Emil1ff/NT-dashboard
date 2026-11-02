import type { Product } from '@services/api/product/productTypes';
import { notFound } from 'next/navigation';
import ProductForm from './ProductForm';

interface ProductViewPageProps {
  productId: string;
  product: Product | null;
}

export default function ProductViewPage({ productId, product }: ProductViewPageProps) {
  if (productId === 'new') {
    return <ProductForm initialData={null} pageTitle='Create New Product' />;
  }

  if (!product) notFound();

  return <ProductForm initialData={product} pageTitle='Edit Product' />;
}
