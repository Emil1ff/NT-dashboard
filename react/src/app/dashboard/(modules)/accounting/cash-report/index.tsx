import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { CashReportPage } from '@features/analytics/reports/cash/components/CashReportPage';

const route = '/dashboard/accounting/cash-report';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingCashReportPage() {
  return <CashReportPage />;
}
