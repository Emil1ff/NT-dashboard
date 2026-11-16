import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/cash-transactions';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingCashTransactionsPage() {
  return <BusinessModuleRoute route={route} />;
}
