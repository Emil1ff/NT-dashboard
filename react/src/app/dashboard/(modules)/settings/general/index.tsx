import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { GeneralSettings } from '@features/administration/settings/general/components/GeneralSettings';

// architecture: frontend-only appearance preferences; no POS business record is mutated here.

const route = '/dashboard/settings/general';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SettingsGeneralPage() {
  return <GeneralSettings />;
}
