import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { SalesPage } from '@features/commerce/sales/components/SalesPage';

const route = '/dashboard/accounting/sales';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingSalesPage() {
  return <SalesPage />;
}
