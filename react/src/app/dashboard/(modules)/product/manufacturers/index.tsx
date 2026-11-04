import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/product/manufacturers';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ProductManufacturersPage() {
  return <BusinessModuleRoute route={route} />;
}
