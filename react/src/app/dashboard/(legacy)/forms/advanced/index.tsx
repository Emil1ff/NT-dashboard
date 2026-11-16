import PageContainer from '@core/layout/PageContainer';
import AdvancedFormPatterns from '@features/examples/forms/components/AdvancedFormPatterns';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('forms.advanced.title') }) };
}

export default async function Page() {
  const { t } = await getServerI18n();

  return (
    <PageContainer
      pageTitle={t('forms.advanced.title')}
      pageDescription={t('forms.advanced.description')}
    >
      <AdvancedFormPatterns />
    </PageContainer>
  );
}
