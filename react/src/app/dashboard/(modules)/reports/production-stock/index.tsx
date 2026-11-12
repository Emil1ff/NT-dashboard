import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ProductionSnapshotReportPage } from '@features/reports/suite/components/ProductionSnapshotReportPage';
import { getProductionReport } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/production-stock';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsProductionStockPage() {
  const data = await getProductionReport('productionStock');
  return <ProductionSnapshotReportPage kind='productionStock' data={data} />;
}
