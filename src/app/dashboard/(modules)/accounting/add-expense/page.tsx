import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/add-expense';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingAddExpensePage() {
  return <BusinessModuleRoute route={route} />;
}
