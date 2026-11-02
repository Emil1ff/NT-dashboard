import PageContainer from '@core/layout/PageContainer';
import SheetFormDemo from '@features/forms/components/SheetFormDemo';

export const metadata = {
  title: 'Dashboard: Sheet Form'
};

export default async function Page() {
  return (
    <PageContainer
      pageTitle='Sheet & Dialog Forms'
      pageDescription='Form patterns inside sheets and dialogs with external submit buttons.'
    >
      <SheetFormDemo />
    </PageContainer>
  );
}
