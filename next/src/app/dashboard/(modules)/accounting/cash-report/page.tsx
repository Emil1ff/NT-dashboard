import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/cash-report';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingCashReportPage() {
  return <BusinessModuleRoute route={route} />;
}
