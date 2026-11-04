import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/product/brands';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ProductBrandsPage() {
  return <BusinessModuleRoute route={route} />;
}
