'use client';

import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { navigationKeysForPath } from './accessConfig';
import { useAccess } from './AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';

export function AccessRouteGuard({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { canNavigate } = useAccess();
  const { t } = useI18n();
  const keys = navigationKeysForPath(pathname);

  if (keys.length === 0 || keys.some(canNavigate)) return children;
  if (keys.includes('dashboard') && canNavigate('invoices.create')) {
    return <Navigate to='/dashboard/accounting/sales/create' replace />;
  }

  return (
    <main className='grid min-h-72 flex-1 place-items-center p-6' role='alert'>
      <div className='max-w-lg space-y-3 text-center'>
        <Icons.warning className='mx-auto size-10 text-destructive' aria-hidden='true' />
        <h1 className='text-xl font-semibold'>403</h1>
        <p className='text-muted-foreground'>{t('common.noAccess')}</p>
      </div>
    </main>
  );
}
