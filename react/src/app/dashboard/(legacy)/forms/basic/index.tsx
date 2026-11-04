import PageContainer from '@core/layout/PageContainer';
import DemoForm from '@shared/components/forms/DemoForm';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('forms.basic.title') }) };
}

export default async function Page() {
  const { t } = await getServerI18n();

  return (
    <PageContainer
      pageTitle={t('forms.basic.title')}
      pageDescription={t('forms.basic.description')}
    >
      <DemoForm />
    </PageContainer>
  );
}
