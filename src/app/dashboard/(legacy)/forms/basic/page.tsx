import PageContainer from '@core/layout/PageContainer';
import DemoForm from '@shared/components/forms/DemoForm';

export const metadata = {
  title: 'Dashboard: Basic Form'
};

export default async function Page() {
  return (
    <PageContainer
      pageTitle='Basic Form'
      pageDescription='A comprehensive form demo with all field types.'
    >
      <DemoForm />
    </PageContainer>
  );
}
