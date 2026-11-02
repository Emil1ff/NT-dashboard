import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/warehouse-sale-price';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsWarehouseSalePricePage() {
  return <BusinessModuleRoute route={route} />;
}
