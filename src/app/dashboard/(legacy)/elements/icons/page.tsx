import IconsViewPage from '@features/elements/components/IconsViewPage';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('icons.title') }) };
}

export default async function page() {
  return <IconsViewPage />;
}
