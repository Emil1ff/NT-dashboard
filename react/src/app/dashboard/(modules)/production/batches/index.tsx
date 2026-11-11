import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ProductionBatchesPage } from '@features/production/batches/components/ProductionBatchesPage';
import { getProductionBatches } from '@services/api/production/productionApi';

const route = '/dashboard/production/batches';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ProductionBatchesRoute() {
  return <ProductionBatchesPage data={await getProductionBatches()} />;
}
