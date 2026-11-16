import { ProductProvider } from '@features/inventory/product/providers/ProductProvider';
import { ProductTable } from '@features/inventory/product/components/productTable/ProductTable';
import { getProducts } from '@services/api/product/productApi';

export default async function loadProductListing() {
  const filters = { page: 1, limit: 100 };
  const data = await getProducts(filters);
  return (
    <ProductProvider filters={filters} data={data}>
      <ProductTable />
    </ProductProvider>
  );
}
