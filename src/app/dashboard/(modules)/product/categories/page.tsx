import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/product/categories';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductCategoriesPage() {
  return <BusinessModuleRoute route={route} />;
}
