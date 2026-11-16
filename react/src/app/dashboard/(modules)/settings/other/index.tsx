import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { OtherSettings } from '@features/administration/settings/other/components/OtherSettings';

const route = '/dashboard/settings/other';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SettingsOtherPage() {
  return <OtherSettings />;
}
