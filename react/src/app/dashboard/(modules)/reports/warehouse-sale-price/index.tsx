import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ReportSuitePage } from '@features/reports/suite/components/ReportSuitePage';
import { getReportSuite } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/warehouse-sale-price';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsWarehouseSalePricePage() {
  const data = await getReportSuite('warehouseSalePrice');
  return <ReportSuitePage kind='warehouseSalePrice' data={data} />;
}
