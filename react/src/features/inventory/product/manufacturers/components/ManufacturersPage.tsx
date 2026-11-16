import { ProductCatalogPage } from '../../catalog/components/ProductCatalogPage';
import type { ProductCatalogResponse } from '@services/api/productCatalog/productCatalogTypes';

export function ManufacturersPage({ data }: { data: ProductCatalogResponse }) {
  return <ProductCatalogPage data={data} kind='manufacturers' />;
}
