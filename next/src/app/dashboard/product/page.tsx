import PageContainer from '@core/layout/PageContainer';
import { buttonVariants } from '@shared/components/ui/Button';
import ProductListingPage from '@features/product/components/ProductListing';
import { searchParamsCache } from '@shared/lib/searchParams';
import { cn } from '@shared/lib/utils';
import { Icons } from '@shared/components/Icons';
import Link from 'next/link';
import { SearchParams } from 'nuqs/server';
import { getProductInfoContent } from '@features/product/infoContent';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.table.listTitle') }) };
}

type pageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: pageProps) {
  const searchParams = await props.searchParams;
  searchParamsCache.parse(searchParams);
  const { t } = await getServerI18n();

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
      <ProductListingPage />
    </PageContainer>
  );
}
