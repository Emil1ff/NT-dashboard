import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/order-sales';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingOrderSalesPage() {
  return <BusinessModuleRoute route={route} />;
}
