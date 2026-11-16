import PageContainer from '@core/layout/PageContainer';
import { AiChatDemo } from '@features/workspace/aiChat/components/AiChatDemo';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('aiChat.title') }) };
}

export default async function Page() {
  return (
    <PageContainer>
      <AiChatDemo />
    </PageContainer>
  );
}
