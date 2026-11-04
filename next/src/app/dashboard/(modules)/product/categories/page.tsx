import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/product/categories';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ProductCategoriesPage() {
  return <BusinessModuleRoute route={route} />;
}
