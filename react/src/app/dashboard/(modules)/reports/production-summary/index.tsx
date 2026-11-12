import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ProductionSnapshotReportPage } from '@features/reports/suite/components/ProductionSnapshotReportPage';
import { getProductionReport } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/production-summary';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsProductionSummaryPage() {
  const data = await getProductionReport('productionSummary');
  return <ProductionSnapshotReportPage kind='productionSummary' data={data} />;
}
