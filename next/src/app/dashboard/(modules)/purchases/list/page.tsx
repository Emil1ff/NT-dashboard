import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/purchases/list';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function PurchasesListPage() {
  return <BusinessModuleRoute route={route} />;
}
