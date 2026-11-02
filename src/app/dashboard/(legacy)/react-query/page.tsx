import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@services/query/queryClient';
import { pokemonQueries } from '@features/reactQueryDemo/api/pokemonQueries';
import { PokemonInfo } from '@features/reactQueryDemo/components/PokemonInfo';
import PageContainer from '@core/layout/PageContainer';
import { Suspense } from 'react';
import { PokemonSkeleton } from '@features/reactQueryDemo/components/PokemonSkeleton';
import { reactQueryInfoContent } from '@features/reactQueryDemo/infoContent';
import { QueryProvider } from '@features/reactQueryDemo/providers/QueryProvider';

export const metadata = {
  title: 'Dashboard: React Query'
};

export default async function ReactQueryPage() {
  const queryClient = getQueryClient();

  // Prefetch on the server — data is ready before client JS loads
  void queryClient.prefetchQuery(pokemonQueries.detail(25));

  return (
    <PageContainer
      pageTitle='React Query'
      pageDescription='Server prefetch + client hydration + suspense query pattern.'
      infoContent={reactQueryInfoContent}
    >
      <QueryProvider>
        <HydrationBoundary state={dehydrate(queryClient)}>
          <Suspense fallback={<PokemonSkeleton />}>
            <PokemonInfo />
          </Suspense>
        </HydrationBoundary>
      </QueryProvider>
    </PageContainer>
  );
}
