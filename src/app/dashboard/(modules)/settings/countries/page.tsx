import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/countries';

export const metadata = getBusinessModuleMetadata(route);

export default function SettingsCountriesPage() {
  return <BusinessModuleRoute route={route} />;
}
