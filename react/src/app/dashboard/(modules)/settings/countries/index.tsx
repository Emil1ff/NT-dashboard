import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/countries';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SettingsCountriesPage() {
  return <BusinessModuleRoute route={route} />;
}
