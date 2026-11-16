import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@services/query/queryClient';
import { pokemonQueries } from '@features/examples/reactQueryDemo/api/pokemonQueries';
import { PokemonInfo } from '@features/examples/reactQueryDemo/components/PokemonInfo';
import PageContainer from '@core/layout/PageContainer';
import { Suspense } from 'react';
import { PokemonSkeleton } from '@features/examples/reactQueryDemo/components/PokemonSkeleton';
import { getReactQueryInfoContent } from '@features/examples/reactQueryDemo/infoContent';
import { QueryProvider } from '@features/examples/reactQueryDemo/providers/QueryProvider';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('reactQuery.title') }) };
}

export default async function ReactQueryPage() {
  const queryClient = getQueryClient();
  const { t } = await getServerI18n();

  // Prefetch on the server — data is ready before client JS loads
  void queryClient.prefetchQuery(pokemonQueries.detail(25));

  return (
    <PageContainer
      pageTitle={t('reactQuery.title')}
      pageDescription={t('reactQuery.description')}
      infoContent={getReactQueryInfoContent(t)}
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
