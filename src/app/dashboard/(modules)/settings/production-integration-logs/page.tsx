import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/settings/production-integration-logs';

export const metadata = getBusinessModuleMetadata(route);

export default function SettingsProductionIntegrationLogsPage() {
  return <BusinessModuleRoute route={route} />;
}
