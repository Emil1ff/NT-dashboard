import { Overview } from '@features/overview/components/OverviewPage';
import { OverviewProvider } from '@features/overview/components/OverviewProvider';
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
