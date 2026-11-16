import PageContainer from '@core/layout/PageContainer';
import SheetFormDemo from '@features/examples/forms/components/SheetFormDemo';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('forms.sheet.title') }) };
}

export default async function Page() {
  const { t } = await getServerI18n();

  return (
    <PageContainer
      pageTitle={t('forms.sheet.title')}
      pageDescription={t('forms.sheet.description')}
    >
      <SheetFormDemo />
    </PageContainer>
  );
}
