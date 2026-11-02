import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/economic-zones';

export const metadata = getBusinessModuleMetadata(route);

export default function SettingsEconomicZonesPage() {
  return <BusinessModuleRoute route={route} />;
}
