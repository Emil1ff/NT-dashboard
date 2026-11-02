import PageContainer from '@core/layout/PageContainer';
import { AiChatDemo } from '@features/aiChat/components/AiChatDemo';

export const metadata = {
  title: 'Dashboard: AI Chat'
};

export default async function Page() {
  return (
    <PageContainer>
      <AiChatDemo />
    </PageContainer>
  );
}
