import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/production/devices';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductionDevicesPage() {
  return <BusinessModuleRoute route={route} />;
}
