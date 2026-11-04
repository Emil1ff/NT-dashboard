import PageContainer from '@core/layout/PageContainer';
import { buttonVariants } from '@shared/components/ui/Button';
import loadProductListing from '@features/product/components/ProductListing';
import { cn } from '@shared/lib/utils';
import { Icons } from '@shared/components/Icons';
import Link from 'next/link';
import { getProductInfoContent } from '@features/product/infoContent';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.table.listTitle') }) };
}

type pageProps = {
  searchParams: Promise<Record<string, string>>;
};

export default async function Page(props: pageProps) {
  const searchParams = await props.searchParams;
  const { t } = await getServerI18n();
  const listing = await loadProductListing(searchParams);

  return (
    <PageContainer
      pageTitle={t('product.table.listTitle')}
      pageDescription={t('product.info.overview.description')}
      scrollMode='contained'
      infoContent={getProductInfoContent(t)}
      pageHeaderAction={
        <Link href='/dashboard/product/new' className={cn(buttonVariants(), 'text-xs md:text-sm')}>
          <Icons.add className='mr-2 h-4 w-4' /> {t('product.action.add')}
        </Link>
      }
    >
      {listing}
    </PageContainer>
  );
}
