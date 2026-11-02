import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/product/brands';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductBrandsPage() {
  return <BusinessModuleRoute route={route} />;
}
