import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/management/stores';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ManagementStoresPage() {
  return <BusinessModuleRoute route={route} />;
}
