import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ReportSuitePage } from '@features/analytics/reports/suite/components/ReportSuitePage';
import { getReportSuite } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/defective-products';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsDefectiveProductsPage() {
  const data = await getReportSuite('defectiveProducts');
  return <ReportSuitePage kind='defectiveProducts' data={data} />;
}
