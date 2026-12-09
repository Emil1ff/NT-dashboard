import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { SalesReportPage } from '@features/analytics/reports/sales/components/SalesReportPage';

const route = '/dashboard/reports/sales';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsSalesPage() {
  return <SalesReportPage />;
}
