import { Overview } from '@features/analytics/overview/components/OverviewPage';
import { OverviewProvider } from '@features/analytics/overview/providers/OverviewProvider';
import { getOverview } from '@services/api/overview/overviewApi';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('overview.title') }) };
}

export default async function OverviewPage() {
  const data = await getOverview();

  return (
    <OverviewProvider initialData={data}>
      <Overview />
    </OverviewProvider>
  );
}
