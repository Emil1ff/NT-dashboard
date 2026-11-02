import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/management/roles';

export const metadata = getBusinessModuleMetadata(route);

export default function ManagementRolesPage() {
  return <BusinessModuleRoute route={route} />;
}
