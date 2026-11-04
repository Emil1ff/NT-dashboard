import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/purchases/receipts';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function PurchasesReceiptsPage() {
  return <BusinessModuleRoute route={route} />;
}
