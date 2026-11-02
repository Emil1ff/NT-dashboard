import PageContainer from '@core/layout/PageContainer';
import { buttonVariants } from '@shared/components/ui/Button';
import ProductListingPage from '@features/product/components/ProductListing';
import { searchParamsCache } from '@shared/lib/searchParams';
import { cn } from '@shared/lib/utils';
import { Icons } from '@shared/components/Icons';
import Link from 'next/link';
import { SearchParams } from 'nuqs/server';
import { productInfoContent } from '@features/product/infoContent';

export const metadata = {
  title: 'Dashboard: Məhsul'
};

type pageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: pageProps) {
  const searchParams = await props.searchParams;
  searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle='Products'
      pageDescription='Manage products with Redux Toolkit and URL-synced filters.'
      scrollMode='contained'
      infoContent={productInfoContent}
      pageHeaderAction={
        <Link href='/dashboard/product/new' className={cn(buttonVariants(), 'text-xs md:text-sm')}>
          <Icons.add className='mr-2 h-4 w-4' /> Add New
        </Link>
      }
    >
      <ProductListingPage />
    </PageContainer>
  );
}
