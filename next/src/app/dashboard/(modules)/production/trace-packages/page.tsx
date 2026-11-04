import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/production/trace-packages';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ProductionTracePackagesPage() {
  return <BusinessModuleRoute route={route} />;
}
