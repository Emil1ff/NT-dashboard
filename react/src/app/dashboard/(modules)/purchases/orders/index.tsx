import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { PurchaseOrdersPage } from '@features/purchases/orders/components/PurchaseOrdersPage';
import { getPurchases } from '@services/api/purchase/purchaseApi';

const route = '/dashboard/purchases/orders';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesOrdersPage() {
  const data = await getPurchases('orders');
  return <PurchaseOrdersPage data={data} />;
}
