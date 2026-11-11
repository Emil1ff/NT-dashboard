import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ProductionOrdersPage } from '@features/production/orders/components/ProductionOrdersPage';
import { getProductionOrders } from '@services/api/production/productionApi';

const route = '/dashboard/production/orders';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ProductionOrdersRoute() {
  return <ProductionOrdersPage data={await getProductionOrders()} />;
}
