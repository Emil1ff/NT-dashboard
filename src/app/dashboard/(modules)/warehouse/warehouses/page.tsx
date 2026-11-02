import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/warehouse/warehouses';

export const metadata = getBusinessModuleMetadata(route);

export default function WarehouseWarehousesPage() {
  return <BusinessModuleRoute route={route} />;
}
