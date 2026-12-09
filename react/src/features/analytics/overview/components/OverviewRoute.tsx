import { useEffect, useState } from 'react';
import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import { OverviewProvider } from '../providers/OverviewProvider';
import { getOverview } from '@services/api/overview/overviewApi';
import type { OverviewData } from '@services/api/overview/overviewTypes';
import { Overview } from './OverviewPage';
import { savedPeriodFilter } from '../utils/periodPreferences';

export function OverviewRoute() {
  const { t } = useI18n();
  const userId = useAppSelector(selectCurrentUser)?.id;
  const { selectedBranch } = usePosBranch();
  const preferenceKey = userId ? 'overview-preferences:' + userId + ':' + selectedBranch.id : null;
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getOverview(savedPeriodFilter(preferenceKey), controller.signal).then(
      (value) => {
        if (!controller.signal.aborted) setData(value);
      },
      (reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : String(reason));
      }
    );
    return () => controller.abort();
  }, [preferenceKey]);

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
    <OverviewProvider initialData={data}>
      <Overview />
    </OverviewProvider>
  );
}
