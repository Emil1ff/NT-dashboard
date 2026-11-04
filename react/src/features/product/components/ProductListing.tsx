import { getProducts } from '@services/api/product/productApi';
import { ProductProvider } from '@features/product/components/ProductProvider';
import { getSortingStateParser } from '@shared/lib/dataTableParsers';
import { ProductTable } from './productTable/ProductTable';

export default async function loadProductListing(params: Record<string, string>) {
  const page = Math.max(1, Number(params.page) || 1);
  const search = params.name;
  const pageLimit = Math.max(1, Number(params.perPage) || 10);
  const categories = params.category;
  const sort = getSortingStateParser().parse(params.sort ?? '') ?? [];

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
