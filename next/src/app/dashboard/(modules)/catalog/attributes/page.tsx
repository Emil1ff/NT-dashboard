import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/catalog/attributes';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function CatalogAttributesPage() {
  return <BusinessModuleRoute route={route} />;
}
