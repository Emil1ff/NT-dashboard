import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/cash-transactions';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingCashTransactionsPage() {
  return <BusinessModuleRoute route={route} />;
}
