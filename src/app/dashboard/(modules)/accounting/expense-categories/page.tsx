import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/expense-categories';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingExpenseCategoriesPage() {
  return <BusinessModuleRoute route={route} />;
}
