import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/production-devices';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsProductionDevicesPage() {
  return <BusinessModuleRoute route={route} />;
}
