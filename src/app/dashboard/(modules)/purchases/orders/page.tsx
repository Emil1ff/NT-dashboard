import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/purchases/orders';

export const metadata = getBusinessModuleMetadata(route);

export default function PurchasesOrdersPage() {
  return <BusinessModuleRoute route={route} />;
}
