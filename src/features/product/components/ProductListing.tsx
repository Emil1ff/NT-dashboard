import { getProducts } from '@services/api/product/productApi';
import { ProductProvider } from '@features/product/components/ProductProvider';
import { searchParamsCache } from '@shared/lib/searchParams';
import { ProductTable } from './productTable/ProductTable';

export default async function ProductListingPage() {
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('name');
  const pageLimit = searchParamsCache.get('perPage');
  const categories = searchParamsCache.get('category');
  const sort = searchParamsCache.get('sort');

  const filters = {
    page,
    limit: pageLimit,
    ...(search && { search }),
    ...(categories && { categories }),
    ...(sort.length > 0 && { sort: JSON.stringify(sort) })
  };

  const data = await getProducts(filters);

  return (
    <ProductProvider filters={filters} data={data}>
      <ProductTable />
    </ProductProvider>
  );
}
