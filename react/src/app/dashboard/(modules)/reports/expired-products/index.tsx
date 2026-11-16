import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/expired-products';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsExpiredProductsPage() {
  return <BusinessModuleRoute route={route} />;
}
