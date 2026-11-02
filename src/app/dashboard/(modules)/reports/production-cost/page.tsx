import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/production-cost';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsProductionCostPage() {
  return <BusinessModuleRoute route={route} />;
}
