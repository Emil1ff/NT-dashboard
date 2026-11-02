import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/order-sales';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingOrderSalesPage() {
  return <BusinessModuleRoute route={route} />;
}
