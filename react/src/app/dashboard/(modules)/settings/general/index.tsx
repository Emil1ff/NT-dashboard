import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { GeneralSettings } from '@features/settings/general/components/GeneralSettings';

const route = '/dashboard/settings/general';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SettingsGeneralPage() {
  return <GeneralSettings />;
}
