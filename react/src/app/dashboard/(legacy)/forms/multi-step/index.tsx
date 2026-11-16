import PageContainer from '@core/layout/PageContainer';
import FormsShowcasePage from '@features/examples/forms/components/FormsShowcasePage';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('forms.multiStep.title') }) };
}

export default async function Page() {
  const { t } = await getServerI18n();

  return (
    <PageContainer
      pageTitle={t('forms.multiStep.title')}
      pageDescription={t('forms.multiStep.description')}
    >
      <FormsShowcasePage />
    </PageContainer>
  );
}
