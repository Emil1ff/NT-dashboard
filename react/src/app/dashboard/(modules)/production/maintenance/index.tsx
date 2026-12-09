import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ProductionMaintenancePage } from '@features/operations/production/maintenance/components/ProductionMaintenancePage';

export async function generateMetadata() {
  return getBusinessModuleMetadata('/dashboard/production/maintenance');
}

export default function ProductionMaintenanceRoute() {
  return <ProductionMaintenancePage />;
}
