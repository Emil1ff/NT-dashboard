'use client';

import { Alert, AlertDescription, AlertTitle } from '@shared/components/ui/Alert';
import { Icons } from '@shared/components/Icons';
import { useI18n } from '@core/i18n/I18nProvider';

interface StatsErrorAlertProps {
  message: string;
  action: React.ReactNode;
}

// Presentational shell for overview stat error boundaries. Each error.tsx owns
// its retry wiring (useTransition + router.refresh + reset) and passes the
// button in via `action` so the recovery path stays visible in the route file.
export function StatsErrorAlert({ message, action }: StatsErrorAlertProps) {
  const { t } = useI18n();

  return (
    <Alert variant='destructive'>
      <Icons.alertCircle className='h-4 w-4' />
      <AlertTitle>{t('common.error')}</AlertTitle>
      <AlertDescription className='flex flex-col items-start gap-3'>
        <span>{message}</span>
        {action}
      </AlertDescription>
    </Alert>
  );
}
