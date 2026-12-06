import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { PurchasesListPage } from '@features/commerce/purchases/list/components/PurchasesListPage';

const route = '/dashboard/purchases/returns';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function PurchasesReturnsPage() {
  return <PurchasesListPage kind='returns' />;
}
