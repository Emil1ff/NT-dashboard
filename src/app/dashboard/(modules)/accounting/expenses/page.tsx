import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/expenses';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingExpensesPage() {
  return <BusinessModuleRoute route={route} />;
}
