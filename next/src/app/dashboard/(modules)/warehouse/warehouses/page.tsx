import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/warehouse/warehouses';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function WarehouseWarehousesPage() {
  return <BusinessModuleRoute route={route} />;
}
