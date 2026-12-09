import { getServerI18n } from '@core/i18n/serverI18n';
import { SalesCheckoutPage } from '@features/commerce/sales/components/SalesCheckoutPage';
import { useSearchParams } from 'react-router-dom';
import { useAccess } from '@core/access/AccessProvider';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('sales.checkout.orderTitle') }) };
}

export default function AccountingOrderSalesCreatePage() {
  const { access } = useAccess();
  const [search] = useSearchParams();
  const draftId = search.get('draft') ?? undefined;
  const draftMode = Boolean(draftId) || search.get('draft_mode') === '1';
  return (
    <SalesCheckoutPage
      key={JSON.stringify([access.branch_id, draftMode, draftId])}
      mode='ordered'
      draftId={draftId}
      draftMode={draftMode}
    />
  );
}
