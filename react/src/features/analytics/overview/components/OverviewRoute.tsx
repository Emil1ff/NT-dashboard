import { lazy, Suspense, useEffect, useState } from 'react';
import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { OverviewProvider } from '../providers/OverviewProvider';
import { getOverview } from '@services/api/overview/overviewApi';
import type { OverviewData } from '@services/api/overview/overviewTypes';

const loadOverview = () => import('./OverviewPage').then(({ Overview }) => ({ default: Overview }));
const Overview = lazy(loadOverview);

export function OverviewRoute() {
  const { t } = useI18n();
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void loadOverview();
    getOverview().then(
      (value) => {
        if (active) setData(value);
      },
      (reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const fallback = (
    <PageContainer pageTitle={t('overview.title')} isLoading>
      <span />
    </PageContainer>
  );

  if (error) {
    return (
      <PageContainer pageTitle={t('overview.title')}>
        <p role='alert' className='p-6 text-sm text-destructive'>
          {t('overview.loadError', { message: error })}
        </p>
      </PageContainer>
    );
  }
  if (!data) return fallback;

  return (
    <Suspense fallback={fallback}>
      <OverviewProvider initialData={data}>
        <Overview />
      </OverviewProvider>
    </Suspense>
  );
}
