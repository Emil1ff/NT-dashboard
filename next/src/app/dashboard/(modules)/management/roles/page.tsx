import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/management/roles';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ManagementRolesPage() {
  return <BusinessModuleRoute route={route} />;
}
