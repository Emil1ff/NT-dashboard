import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/product/defective-products';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductDefectiveProductsPage() {
  return <BusinessModuleRoute route={route} />;
}
