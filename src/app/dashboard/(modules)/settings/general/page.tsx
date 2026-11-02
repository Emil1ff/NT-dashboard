import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/general';

export const metadata = getBusinessModuleMetadata(route);

export default function SettingsGeneralPage() {
  return <BusinessModuleRoute route={route} />;
}
