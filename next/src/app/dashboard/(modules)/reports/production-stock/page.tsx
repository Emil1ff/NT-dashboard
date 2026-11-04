import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/production-stock';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsProductionStockPage() {
  return <BusinessModuleRoute route={route} />;
}
