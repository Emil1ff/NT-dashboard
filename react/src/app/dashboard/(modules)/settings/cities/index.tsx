import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/cities';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SettingsCitiesPage() {
  return <BusinessModuleRoute route={route} />;
}
