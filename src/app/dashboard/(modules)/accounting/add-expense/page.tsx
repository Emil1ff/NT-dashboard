import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/add-expense';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingAddExpensePage() {
  return <BusinessModuleRoute route={route} />;
}
