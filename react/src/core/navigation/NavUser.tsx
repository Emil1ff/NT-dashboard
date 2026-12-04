'use client';

import { useEffect, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { logout, selectAuthStatus } from '@core/store/slices/authSlice';
import { useI18n } from '@core/i18n/I18nProvider';
import { LOCALES, localeLabels, type Locale } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { Avatar, AvatarFallback, AvatarImage } from '@shared/components/ui/Avatar';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@shared/components/ui/Sidebar';
import { useNotificationStore } from '@features/platform/notifications/utils/notificationStore';

interface NavUserProps {
  user: { name: string; email: string; avatar?: string | null; role?: string; isDemo?: boolean };
  variant?: 'sidebar' | 'header';
}

export function NavUser({ user, variant = 'sidebar' }: NavUserProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const inCashier =
    pathname === '/dashboard/accounting/sales/create' ||
    pathname === '/dashboard/accounting/order-sales/create';
  const { locale, setLocale, t, tp } = useI18n();
  const { isMobile } = useSidebar();
  const authStatus = useAppSelector(selectAuthStatus);
  const [isLocalePending, startLocaleTransition] = useTransition();
  const { loadNotifications, unreadCount } = useNotificationStore();
  const isHeader = variant === 'header';
  const isLoading = authStatus === 'loading' || isLocalePending;
  const notificationCount = unreadCount();

  useEffect(() => {
    if (!isHeader || inCashier) return;
    const timeout = window.setTimeout(loadNotifications, 2000);
    return () => window.clearTimeout(timeout);
  }, [inCashier, isHeader, loadNotifications]);

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function handleLogout() {
    try {
      await dispatch(logout()).unwrap();
      router.replace('/login');
      router.refresh();
    } catch {
      toast.error(t('auth.logoutFailed'));
    }
  }

  function changeLocale(nextLocale: Locale) {
    if (nextLocale === locale) return;
    setLocale(nextLocale);
    startLocaleTransition(() => router.refresh());
  }

  const menu = (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open && inCashier) loadNotifications();
      }}
    >
      <DropdownMenuTrigger
        aria-label={`${user.name}, ${t('auth.signedIn')}`}
        render={
          isHeader ? (
            <Button
              variant='outline'
              className='relative h-10 max-w-52 justify-start gap-2 rounded-xl px-1.5 shadow-xs sm:px-2'
            />
          ) : (
            <SidebarMenuButton
              size='lg'
              className='data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground'
            />
          )
        }
      >
        <span className='relative shrink-0'>
          <Avatar className='size-8 rounded-lg'>
            <AvatarImage src={user.avatar ?? undefined} alt={user.name} />
            <AvatarFallback className='bg-primary/10 text-primary rounded-lg'>
              {initials}
            </AvatarFallback>
          </Avatar>
          <span
            aria-hidden='true'
            className='ring-background absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-emerald-500 ring-2'
          />
        </span>
        {isHeader && (
          <span className='hidden min-w-0 flex-1 text-left leading-tight xl:grid'>
            <span className='max-w-32 truncate text-sm font-semibold'>{user.name}</span>
            <span className='mt-0.5 truncate text-[11px] text-muted-foreground'>
              {t(user.isDemo ? 'auth.demoAccount' : 'auth.signedIn')}
            </span>
          </span>
        )}
        {isHeader && (
          <Icons.chevronsDown className='ml-0.5 hidden size-4 text-muted-foreground xl:block' />
        )}
        {!isHeader && (
          <span className='grid min-w-0 flex-1 text-left text-[15px] leading-tight group-data-[collapsible=icon]:hidden'>
            <span className='max-w-36 truncate text-[15px] font-semibold'>{user.name}</span>
            <span className='mt-0.5 truncate text-[13px] text-muted-foreground'>
              {t(user.isDemo ? 'auth.demoAccount' : 'auth.signedIn')}
            </span>
          </span>
        )}
        {!isHeader && (
          <Icons.chevronsDown className='ml-auto size-4 group-data-[collapsible=icon]:hidden' />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className='w-[min(22rem,calc(100vw-2rem))] rounded-xl p-2'
        side={isHeader || isMobile ? 'bottom' : 'right'}
        align='end'
        sideOffset={8}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className='rounded-lg bg-muted/45 p-3 font-normal'>
            <div className='flex items-center gap-3'>
              <span className='relative shrink-0'>
                <Avatar className='size-12 rounded-xl'>
                  <AvatarImage src={user.avatar ?? undefined} alt={user.name} />
                  <AvatarFallback className='rounded-xl bg-primary/10 font-semibold text-primary'>
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className='absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-emerald-500 ring-2 ring-background' />
              </span>
              <span className='min-w-0 flex-1'>
                <span className='block truncate text-sm font-semibold text-foreground'>
                  {user.name}
                </span>
                <span className='mt-0.5 block truncate text-xs text-muted-foreground'>
                  {user.email}
                </span>
                <span className='mt-2 flex flex-wrap items-center gap-1.5'>
                  {user.role && <Badge variant='outline'>{user.role}</Badge>}
                  <Badge className='bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
                    {t('auth.signedIn')}
                  </Badge>
                  {user.isDemo && <Badge variant='secondary'>{t('auth.demoAccount')}</Badge>}
                </span>
              </span>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            className='gap-3 px-2.5 py-2.5'
            render={
              <Link href='/dashboard/notifications' aria-label={t('account.notifications')} />
            }
          >
            <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary'>
              <Icons.notification className='size-4' />
            </span>
            <span className='min-w-0 flex-1'>
              <span className='block font-medium'>{t('account.notifications')}</span>
              <span className='block truncate text-xs text-muted-foreground'>
                {notificationCount > 0
                  ? tp('notifications.newCount', notificationCount)
                  : t('notifications.emptyYet')}
              </span>
            </span>
            {notificationCount > 0 && (
              <Badge variant='destructive'>
                {notificationCount > 99 ? '99+' : notificationCount}
              </Badge>
            )}
            <Icons.chevronRight className='text-muted-foreground' />
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel className='px-2.5 pt-1.5'>{t('common.language')}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <div className='grid grid-cols-3 gap-1 px-1 pb-1'>
          {LOCALES.map((item) => (
            <Button
              key={item}
              type='button'
              size='sm'
              variant={locale === item ? 'secondary' : 'ghost'}
              className='h-auto min-w-0 flex-col gap-0.5 px-1.5 py-2'
              disabled={isLocalePending}
              onClick={() => changeLocale(item)}
            >
              <span className='text-[10px] font-semibold tracking-wider text-muted-foreground uppercase'>
                {item}
              </span>
              <span className='max-w-full truncate text-xs'>{localeLabels[item]}</span>
            </Button>
          ))}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant='destructive'
          className='gap-3 px-2.5 py-2.5'
          disabled={isLoading}
          onClick={() => void handleLogout()}
        >
          <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10'>
            <Icons.logout className='size-4' />
          </span>
          <span className='font-medium'>{t(isLoading ? 'auth.signingOut' : 'auth.signOut')}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return isHeader ? (
    menu
  ) : (
    <SidebarMenu>
      <SidebarMenuItem>{menu}</SidebarMenuItem>
    </SidebarMenu>
  );
}
