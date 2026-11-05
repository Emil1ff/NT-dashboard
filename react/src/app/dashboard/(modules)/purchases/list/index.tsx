import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { PurchasePage } from '@features/purchase/components/PurchasePage';
import { getPurchases } from '@services/api/purchase/purchaseApi';

const route = '/dashboard/purchases/list';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesListPage() {
  const data = await getPurchases('list');
  return <PurchasePage kind='list' data={data} />;
}
