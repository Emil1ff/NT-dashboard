import { ProductCatalogPage } from '../../catalog/components/ProductCatalogPage';
import type { ProductCatalogResponse } from '@services/api/productCatalog/productCatalogTypes';

export function BrandsPage({ data }: { data: ProductCatalogResponse }) {
  return <ProductCatalogPage data={data} kind='brands' />;
}
