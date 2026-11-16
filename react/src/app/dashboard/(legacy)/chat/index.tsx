import ChatViewPage from '@features/workspace/chat/components/ChatViewPage';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('chat.title') }) };
}

export default async function Page() {
  return <ChatViewPage />;
}
