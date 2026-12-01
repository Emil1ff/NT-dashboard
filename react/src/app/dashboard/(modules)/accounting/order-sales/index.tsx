import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { OrderedSaleDraftPage } from '@features/commerce/sales/components/OrderedSaleDraftPage';

const route = '/dashboard/accounting/order-sales';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingOrderSalesPage() {
  return <OrderedSaleDraftPage />;
}
