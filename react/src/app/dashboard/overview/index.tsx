import { getServerI18n } from '@core/i18n/serverI18n';
import { OverviewRoute } from '@features/analytics/overview/components/OverviewRoute';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('overview.title') }) };
}

export default function OverviewPage() {
  return <OverviewRoute />;
}
