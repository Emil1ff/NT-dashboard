import { Outlet } from 'react-router-dom';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import KBar from '@core/navigation/command/KBar';
import AppSidebar from '@core/layout/AppSidebar';
import Header from '@core/layout/Header';
import { InfoSidebar } from '@core/layout/InfoSidebar';
import { useI18n } from '@core/i18n/I18nProvider';
import { NotificationCenter } from '@features/platform/notifications/components/NotificationCenter';
import { CursorGlow } from '@shared/components/CursorGlow';
import { InfobarProvider } from '@shared/components/ui/Infobar';
import { SidebarInset, SidebarProvider } from '@shared/components/ui/Sidebar';
import { Toaster } from '@shared/components/ui/Sonner';
import { PosBranchGate } from '@core/layout/PosBranchGate';
import { AccessProvider } from '@core/access/AccessProvider';
import { AccessRouteGuard } from '@core/access/AccessRouteGuard';

function sidebarStartsOpen(): boolean {
  return document.cookie.split('; ').some((value) => value === 'sidebar_state=true');
}

export function DashboardLayout() {
  const { t } = useI18n();

  return (
    <PosBranchGate>
      <AccessProvider>
        <NuqsAdapter>
          <CursorGlow />
          <Toaster />
          <KBar>
            <SidebarProvider
              defaultOpen={sidebarStartsOpen()}
              className='h-svh min-h-0 overflow-hidden'
            >
              <a
                href='#main-content'
                className='bg-background ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-50 focus:ring-2'
              >
                {t('common.skipToContent')}
              </a>
              <AppSidebar />
              <SidebarInset
                id='main-content'
                tabIndex={-1}
                className='min-h-0 overflow-hidden scroll-mt-16'
              >
                <Header actions={<NotificationCenter />} />
                <InfobarProvider defaultOpen={false} className='min-h-0 overflow-hidden'>
                  <AccessRouteGuard>
                    <Outlet />
                  </AccessRouteGuard>
                  <InfoSidebar side='right' />
                </InfobarProvider>
              </SidebarInset>
            </SidebarProvider>
          </KBar>
        </NuqsAdapter>
      </AccessProvider>
    </PosBranchGate>
  );
}
