'use client';

import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { navigationKeysForPath } from './accessConfig';
import { useAccess } from './AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { findNavigationEntry, navGroups } from '@core/config/navConfig';
import { useFilteredNavGroups, useFilteredNavItems } from '@core/navigation/useNav';
import { Icons } from '@shared/components/Icons';

export function AccessRouteGuard({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { canNavigate } = useAccess();
  const keys = navigationKeysForPath(pathname);

  if (pathname === '/dashboard' || pathname === '/dashboard/' || keys.some(canNavigate)) {
    return children;
  }
  if (keys.includes('dashboard') && canNavigate('invoices.create')) {
    return <Navigate to='/dashboard/accounting/sales/create' replace />;
  }

  return <AccessDenied />;
}

export function RedirectToAccessibleSection({ fallback }: { fallback: string }) {
  const { pathname } = useLocation();
  const children = findNavigationEntry(pathname.replace(/\/$/, ''))?.item.items ?? [];
  const visible = useFilteredNavItems(children);
  if (children.length && !visible.length) return <AccessDenied />;
  return <Navigate to={visible[0]?.url ?? fallback} replace />;
}

export function DashboardHomeRedirect() {
  const { canNavigate } = useAccess();
  const groups = useFilteredNavGroups(navGroups);
  if (canNavigate('dashboard')) return <Navigate to='/dashboard/overview' replace />;
  if (canNavigate('invoices.create'))
    return <Navigate to='/dashboard/accounting/sales/create' replace />;
  const first = groups[0]?.items[0];
  return first ? <Navigate to={first.items?.[0]?.url ?? first.url} replace /> : <AccessDenied />;
}

function AccessDenied() {
  const { t } = useI18n();
  return (
    <main className='grid min-h-72 flex-1 place-items-center p-6' role='alert'>
      <div className='max-w-lg space-y-3 text-center'>
        <Icons.warning className='mx-auto size-10 text-destructive' aria-hidden='true' />
        <h1 className='text-xl font-semibold'>{t('common.noAccess')}</h1>
      </div>
    </main>
  );
}
