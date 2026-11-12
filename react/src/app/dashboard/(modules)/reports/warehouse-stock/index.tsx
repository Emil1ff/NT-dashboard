import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ReportSuitePage } from '@features/reports/suite/components/ReportSuitePage';
import { getReportSuite } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/warehouse-stock';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsWarehouseStockPage() {
  const data = await getReportSuite('warehouseStock');
  return <ReportSuitePage kind='warehouseStock' data={data} />;
}
