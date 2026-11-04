import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/expense-categories';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingExpenseCategoriesPage() {
  return <BusinessModuleRoute route={route} />;
}
