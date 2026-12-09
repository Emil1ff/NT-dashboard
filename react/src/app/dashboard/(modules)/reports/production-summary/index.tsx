import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ProductionSnapshotReportPage } from '@features/analytics/reports/suite/components/ProductionSnapshotReportPage';

const route = '/dashboard/reports/production-summary';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsProductionSummaryPage() {
  return <ProductionSnapshotReportPage kind='productionSummary' />;
}
