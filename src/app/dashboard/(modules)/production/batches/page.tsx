import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/production/batches';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductionBatchesPage() {
  return <BusinessModuleRoute route={route} />;
}
