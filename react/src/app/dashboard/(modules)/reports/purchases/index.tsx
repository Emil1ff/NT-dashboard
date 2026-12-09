import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ReportSuitePage } from '@features/analytics/reports/suite/components/ReportSuitePage';

const route = '/dashboard/reports/purchases';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsPurchasesPage() {
  return <ReportSuitePage kind='purchases' />;
}
