import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/expenses';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingExpensesPage() {
  return <BusinessModuleRoute route={route} />;
}
