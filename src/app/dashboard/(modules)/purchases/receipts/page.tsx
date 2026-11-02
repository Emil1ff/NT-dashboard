import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/purchases/receipts';

export const metadata = getBusinessModuleMetadata(route);

export default function PurchasesReceiptsPage() {
  return <BusinessModuleRoute route={route} />;
}
