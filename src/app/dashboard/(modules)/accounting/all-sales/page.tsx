import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/all-sales';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingAllSalesPage() {
  return <BusinessModuleRoute route={route} />;
}
