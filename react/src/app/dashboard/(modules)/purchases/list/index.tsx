import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { PurchasesListPage } from '@features/commerce/purchases/list/components/PurchasesListPage';
import { getPurchases } from '@services/api/purchase/purchaseApi';

const route = '/dashboard/purchases/list';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesListRoute() {
  const data = await getPurchases('list');
  return <PurchasesListPage data={data} />;
}
