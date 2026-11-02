import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/production/trace-packages';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductionTracePackagesPage() {
  return <BusinessModuleRoute route={route} />;
}
