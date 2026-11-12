import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ReportSuitePage } from '@features/reports/suite/components/ReportSuitePage';
import { getReportSuite } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/purchases';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsPurchasesPage() {
  const data = await getReportSuite('purchases');
  return <ReportSuitePage kind='purchases' data={data} />;
}
