import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { GeneralSettings } from '@features/administration/settings/general/components/GeneralSettings';

const route = '/dashboard/settings/general';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SettingsGeneralPage() {
  return <GeneralSettings />;
}
