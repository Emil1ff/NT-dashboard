import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ProductionOrdersPage } from '@features/operations/production/orders/components/ProductionOrdersPage';

const route = '/dashboard/production/orders';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ProductionOrdersRoute() {
  return <ProductionOrdersPage />;
}
