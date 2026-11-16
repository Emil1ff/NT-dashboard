import NotificationsPage from '@features/platform/notifications/components/NotificationsPage';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('notifications.title') }) };
}

export default async function Page() {
  return <NotificationsPage />;
}
