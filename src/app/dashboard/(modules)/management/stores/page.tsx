import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/management/stores';

export const metadata = getBusinessModuleMetadata(route);

export default function ManagementStoresPage() {
  return <BusinessModuleRoute route={route} />;
}
