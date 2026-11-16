import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ProductionSnapshotReportPage } from '@features/analytics/reports/suite/components/ProductionSnapshotReportPage';
import { getProductionReport } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/production-defective-loss';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsProductionDefectiveLossPage() {
  const data = await getProductionReport('productionDefectiveLoss');
  return <ProductionSnapshotReportPage kind='productionDefectiveLoss' data={data} />;
}
