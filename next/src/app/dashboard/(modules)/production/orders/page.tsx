import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/production/orders';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ProductionOrdersPage() {
  return <BusinessModuleRoute route={route} />;
}
