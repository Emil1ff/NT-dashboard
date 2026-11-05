import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { PurchasePage } from '@features/purchase/components/PurchasePage';
import { getPurchases } from '@services/api/purchase/purchaseApi';

const route = '/dashboard/purchases/orders';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesOrdersPage() {
  const data = await getPurchases('orders');
  return <PurchasePage kind='orders' data={data} />;
}
