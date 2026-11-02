import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/expired-products';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsExpiredProductsPage() {
  return <BusinessModuleRoute route={route} />;
}
