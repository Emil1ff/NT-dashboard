import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ReportSuitePage } from '@features/analytics/reports/suite/components/ReportSuitePage';
import { getReportSuite } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/payments';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsPaymentsPage() {
  const data = await getReportSuite('payments');
  return <ReportSuitePage kind='payments' data={data} />;
}
