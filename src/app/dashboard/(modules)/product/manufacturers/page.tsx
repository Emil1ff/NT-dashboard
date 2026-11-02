import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/product/manufacturers';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductManufacturersPage() {
  return <BusinessModuleRoute route={route} />;
}
