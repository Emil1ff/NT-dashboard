import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/catalog/weight-units';

export const metadata = getBusinessModuleMetadata(route);

export default function CatalogWeightUnitsPage() {
  return <BusinessModuleRoute route={route} />;
}
