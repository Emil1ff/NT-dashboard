import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/production-summary';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsProductionSummaryPage() {
  return <BusinessModuleRoute route={route} />;
}
