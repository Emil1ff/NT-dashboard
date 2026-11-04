import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/general';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SettingsGeneralPage() {
  return <BusinessModuleRoute route={route} />;
}
