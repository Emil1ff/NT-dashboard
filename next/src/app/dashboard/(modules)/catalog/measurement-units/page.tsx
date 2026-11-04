import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/catalog/measurement-units';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function CatalogMeasurementUnitsPage() {
  return <BusinessModuleRoute route={route} />;
}
