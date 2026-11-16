import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { PurchaseOrdersPage } from '@features/commerce/purchases/orders/components/PurchaseOrdersPage';
import { getPurchases } from '@services/api/purchase/purchaseApi';

const route = '/dashboard/purchases/orders';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesOrdersPage() {
  const data = await getPurchases('orders');
  return <PurchaseOrdersPage data={data} />;
}
