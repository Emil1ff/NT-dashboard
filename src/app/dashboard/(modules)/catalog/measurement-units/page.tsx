import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/catalog/measurement-units';

export const metadata = getBusinessModuleMetadata(route);

export default function CatalogMeasurementUnitsPage() {
  return <BusinessModuleRoute route={route} />;
}
