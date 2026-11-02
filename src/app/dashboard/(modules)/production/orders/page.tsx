import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/production/orders';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductionOrdersPage() {
  return <BusinessModuleRoute route={route} />;
}
