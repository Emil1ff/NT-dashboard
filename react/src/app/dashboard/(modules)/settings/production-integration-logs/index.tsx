import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/production-integration-logs';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SettingsProductionIntegrationLogsPage() {
  return <BusinessModuleRoute route={route} />;
}
