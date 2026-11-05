import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { PurchasePage } from '@features/purchase/components/PurchasePage';
import { getPurchases } from '@services/api/purchase/purchaseApi';

const route = '/dashboard/purchases/receipts';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesReceiptsPage() {
  const data = await getPurchases('receipts');
  return <PurchasePage kind='receipts' data={data} />;
}
