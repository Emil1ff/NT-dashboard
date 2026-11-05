import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { PurchasePage } from '@features/purchase/components/PurchasePage';
import { getPurchases } from '@services/api/purchase/purchaseApi';

const route = '/dashboard/purchases/returns';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesReturnsPage() {
  const data = await getPurchases('returns');
  return <PurchasePage kind='returns' data={data} />;
}
