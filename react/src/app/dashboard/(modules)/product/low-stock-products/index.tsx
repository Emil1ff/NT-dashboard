import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/product/low-stock-products';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ProductLowStockProductsPage() {
  return <BusinessModuleRoute route={route} />;
}
