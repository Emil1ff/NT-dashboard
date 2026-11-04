import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/production-cost';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsProductionCostPage() {
  return <BusinessModuleRoute route={route} />;
}
