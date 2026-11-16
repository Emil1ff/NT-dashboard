import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ProductionDevicesPage } from '@features/operations/production/devices/components/ProductionDevicesPage';
import { getProductionDevices } from '@services/api/production/productionApi';

const route = '/dashboard/production/devices';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ProductionDevicesRoute() {
  return <ProductionDevicesPage data={await getProductionDevices()} />;
}
