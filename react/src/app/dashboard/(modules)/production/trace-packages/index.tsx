import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ProductionPackagesPage } from '@features/operations/production/trace-packages/components/ProductionPackagesPage';

const route = '/dashboard/production/trace-packages';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ProductionTracePackagesPage() {
  return <ProductionPackagesPage />;
}
