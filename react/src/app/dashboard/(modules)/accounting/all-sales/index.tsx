import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/all-sales';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingAllSalesPage() {
  return <BusinessModuleRoute route={route} />;
}
