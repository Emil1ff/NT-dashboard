import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ProductionPackagesPage } from '@features/production/trace-packages/components/ProductionPackagesPage';
import { getProductionPackages } from '@services/api/production/productionApi';

const route = '/dashboard/production/trace-packages';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ProductionTracePackagesPage() {
  return <ProductionPackagesPage data={await getProductionPackages()} />;
}
