import PageContainer from '@core/layout/PageContainer';
import FormsShowcasePage from '@features/forms/components/FormsShowcasePage';

export const metadata = {
  title: 'Dashboard: Multi-Step Form'
};

export default async function Page() {
  return (
    <PageContainer pageTitle='Multi-Step Form' pageDescription='Multi-step wizard form pattern.'>
      <FormsShowcasePage />
    </PageContainer>
  );
}
