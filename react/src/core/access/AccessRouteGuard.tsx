'use client';

import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { navigationKeyForPath } from './accessConfig';
import { useAccess } from './AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';

export function AccessRouteGuard({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { can, canNavigate } = useAccess();
  const { t } = useI18n();
  const key = navigationKeyForPath(pathname);

  if (!key || canNavigate(key)) return children;
  if (pathname === '/dashboard/overview' && can('invoice_create_edit.create')) {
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
