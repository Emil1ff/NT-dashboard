import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { PosProductionReportPage } from '@features/analytics/reports/suite/components/PosProductionReportPage';

const route = '/dashboard/reports/pos-production';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsPosProductionPage() {
  return <PosProductionReportPage />;
}
