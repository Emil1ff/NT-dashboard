'use client';

import { Button } from '@shared/components/ui/Button';
import { Icons } from '@shared/components/Icons';
import { StatsErrorAlert } from '@features/overview/components/StatsError';
import { useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';
import * as Sentry from '@sentry/nextjs';
import { useI18n } from '@core/i18n/I18nProvider';

export default function OverviewError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { t } = useI18n();

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  // Defer the refresh until the next render phase so React settles pending states first
  const retry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <StatsErrorAlert
      message={t('overview.loadError')}
      action={
        <>
          <Button variant='outline' size='sm' onClick={retry} disabled={isPending}>
            {isPending ? (
              <>
                <Icons.spinner className='mr-2 h-4 w-4 animate-spin' aria-hidden='true' />
                {t('common.retrying')}
              </>
            ) : (
              t('common.tryAgain')
            )}
          </Button>
          <span role='status' aria-live='polite' className='sr-only'>
            {isPending ? t('common.retrying') : ''}
          </span>
        </>
      }
    />
  );
}
