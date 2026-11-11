import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ProductionStockReceiptsPage } from '@features/production/stock-receipts/components/ProductionStockReceiptsPage';
import { getProductionStockReceipts } from '@services/api/production/productionApi';

const route = '/dashboard/production/stock-receipts';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ProductionStockReceiptsRoute() {
  return <ProductionStockReceiptsPage data={await getProductionStockReceipts()} />;
}
