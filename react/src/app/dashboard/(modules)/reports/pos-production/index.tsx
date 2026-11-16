import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { PosProductionReportPage } from '@features/analytics/reports/suite/components/PosProductionReportPage';
import { getPosProductionReport } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/pos-production';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsPosProductionPage() {
  const data = await getPosProductionReport();
  return <PosProductionReportPage data={data} />;
}
