import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { SalesPage } from '@features/commerce/sales/components/SalesPage';
import { getSales } from '@services/api/sales/salesApi';

const route = '/dashboard/accounting/sales';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function AccountingSalesPage() {
  const data = await getSales();
  return <SalesPage data={data} />;
}
