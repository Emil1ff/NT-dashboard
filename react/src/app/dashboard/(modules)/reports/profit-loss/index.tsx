import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ProfitLossReportPage } from '@features/analytics/reports/suite/components/ProfitLossReportPage';
import { getProfitLossReport } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/profit-loss';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsProfitLossPage() {
  const data = await getProfitLossReport();
  return <ProfitLossReportPage data={data} />;
}
