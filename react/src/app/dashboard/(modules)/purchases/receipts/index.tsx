import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { PurchaseReceiptsPage } from '@features/commerce/purchases/receipts/components/PurchaseReceiptsPage';
import { getPurchases } from '@services/api/purchase/purchaseApi';

const route = '/dashboard/purchases/receipts';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesReceiptsPage() {
  const data = await getPurchases('receipts');
  return <PurchaseReceiptsPage data={data} />;
}
