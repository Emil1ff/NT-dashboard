import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/catalog/attributes';

export const metadata = getBusinessModuleMetadata(route);

export default function CatalogAttributesPage() {
  return <BusinessModuleRoute route={route} />;
}
