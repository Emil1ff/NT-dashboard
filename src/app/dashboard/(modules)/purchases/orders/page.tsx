import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/purchases/orders';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function PurchasesOrdersPage() {
  return <BusinessModuleRoute route={route} />;
}
