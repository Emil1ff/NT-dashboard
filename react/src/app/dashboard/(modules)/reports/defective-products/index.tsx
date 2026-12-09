import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ReportSuitePage } from '@features/analytics/reports/suite/components/ReportSuitePage';

const route = '/dashboard/reports/defective-products';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsDefectiveProductsPage() {
  return <ReportSuitePage kind='defectiveProducts' />;
}
