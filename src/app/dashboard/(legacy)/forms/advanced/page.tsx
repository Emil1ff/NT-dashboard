import PageContainer from '@core/layout/PageContainer';
import AdvancedFormPatterns from '@features/forms/components/AdvancedFormPatterns';

export const metadata = {
  title: 'Dashboard: Advanced Form Patterns'
};

export default async function Page() {
  return (
    <PageContainer
      pageTitle='Advanced Form Patterns'
      pageDescription='Linked fields, async validation, dynamic rows, nested objects, cross-field validation, and form-level errors.'
    >
      <AdvancedFormPatterns />
    </PageContainer>
  );
}
