import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/cities';

export const metadata = getBusinessModuleMetadata(route);

export default function SettingsCitiesPage() {
  return <BusinessModuleRoute route={route} />;
}
