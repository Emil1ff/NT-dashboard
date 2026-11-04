import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/purchases/returns';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function PurchasesReturnsPage() {
  return <BusinessModuleRoute route={route} />;
}
