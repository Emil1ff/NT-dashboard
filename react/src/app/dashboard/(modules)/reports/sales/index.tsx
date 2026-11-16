import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { SalesReportPage } from '@features/analytics/reports/sales/components/SalesReportPage';
import { getSalesReport } from '@services/api/reports/salesReportApi';

const route = '/dashboard/reports/sales';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsSalesPage() {
  const data = await getSalesReport();
  return <SalesReportPage data={data} />;
}
