import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/economic-zones';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SettingsEconomicZonesPage() {
  return <BusinessModuleRoute route={route} />;
}
