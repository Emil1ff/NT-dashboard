import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/production-summary';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsProductionSummaryPage() {
  return <BusinessModuleRoute route={route} />;
}
