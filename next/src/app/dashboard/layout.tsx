import { getCurrentUser } from '@services/api/auth/authApi';
import { redirect } from 'next/navigation';
import KBar from '@core/navigation/command/KBar';
import AppSidebar from '@core/layout/AppSidebar';
import Header from '@core/layout/Header';
import { InfoSidebar } from '@core/layout/InfoSidebar';
import { InfobarProvider } from '@shared/components/ui/Infobar';
import { SidebarInset, SidebarProvider } from '@shared/components/ui/Sidebar';
import { NotificationCenter } from '@features/notifications/components/NotificationCenter';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getServerI18n } from '@core/i18n/serverI18n';

export const metadata: Metadata = {
  title: { absolute: 'MIB POS' },
  description: 'MIB POS',
  robots: {
    index: false,
    follow: false
  }
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) redirect('/login');

  // Persisting the sidebar state in the cookie.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get('sidebar_state')?.value === 'true';
  const { t } = await getServerI18n();
  return (
    <KBar>
      <SidebarProvider defaultOpen={defaultOpen} className='h-svh min-h-0 overflow-hidden'>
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
            {children}
            <InfoSidebar side='right' />
          </InfobarProvider>
        </SidebarInset>
      </SidebarProvider>
    </KBar>
  );
}
