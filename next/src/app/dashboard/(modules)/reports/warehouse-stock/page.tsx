import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/warehouse-stock';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsWarehouseStockPage() {
  return <BusinessModuleRoute route={route} />;
}
