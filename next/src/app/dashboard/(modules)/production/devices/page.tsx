import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/production/devices';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ProductionDevicesPage() {
  return <BusinessModuleRoute route={route} />;
}
