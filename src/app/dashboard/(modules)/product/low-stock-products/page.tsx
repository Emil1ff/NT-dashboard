import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/product/low-stock-products';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductLowStockProductsPage() {
  return <BusinessModuleRoute route={route} />;
}
