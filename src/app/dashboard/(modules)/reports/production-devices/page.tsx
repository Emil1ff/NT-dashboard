import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/production-devices';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsProductionDevicesPage() {
  return <BusinessModuleRoute route={route} />;
}
