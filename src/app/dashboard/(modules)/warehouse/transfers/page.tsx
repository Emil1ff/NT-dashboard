import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/warehouse/transfers';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function WarehouseTransfersPage() {
  return <BusinessModuleRoute route={route} />;
}
