import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { PurchaseReturnsPage } from '@features/commerce/purchases/returns/components/PurchaseReturnsPage';
import { getPurchases } from '@services/api/purchase/purchaseApi';

const route = '/dashboard/purchases/returns';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesReturnsPage() {
  const data = await getPurchases('returns');
  return <PurchaseReturnsPage data={data} />;
}
