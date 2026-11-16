import PageContainer from '@core/layout/PageContainer';
import loadProductListing from '@features/inventory/product/components/ProductListing';
import { ProductBarcodeDownloadButton } from '@features/inventory/product/components/ProductBarcodeDownloadButton';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.table.listTitle') }) };
}

export default async function Page() {
  const { t } = await getServerI18n();
  const listing = await loadProductListing();

  return (
    <PageContainer
      pageTitle={t('product.table.listTitle')}
      scrollMode='contained'
      pageHeaderAction={<ProductBarcodeDownloadButton />}
    >
      {listing}
    </PageContainer>
  );
}
