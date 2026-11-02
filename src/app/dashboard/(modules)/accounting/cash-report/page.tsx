import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/cash-report';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingCashReportPage() {
  return <BusinessModuleRoute route={route} />;
}
