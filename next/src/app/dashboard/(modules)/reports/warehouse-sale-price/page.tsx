import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/warehouse-sale-price';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsWarehouseSalePricePage() {
  return <BusinessModuleRoute route={route} />;
}
