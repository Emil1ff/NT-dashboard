'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { logout, selectAuthStatus } from '@core/store/slices/authSlice';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { Avatar, AvatarFallback, AvatarImage } from '@shared/components/ui/Avatar';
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

interface NavUserProps {
  user: { name: string; email: string; avatar?: string | null; role?: string; isDemo?: boolean };
  variant?: 'sidebar' | 'header';
}

export function NavUser({ user, variant = 'sidebar' }: NavUserProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { t } = useI18n();
  const { isMobile } = useSidebar();
  const authStatus = useAppSelector(selectAuthStatus);
  const isLoading = authStatus === 'loading';
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const isHeader = variant === 'header';

  async function handleLogout() {
    try {
      await dispatch(logout()).unwrap();
      router.replace('/login');
      router.refresh();
    } catch {
      toast.error(t('auth.logoutFailed'));
    }
  }

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${user.name}, ${t('auth.signedIn')}`}
        render={
          isHeader ? (
            <Button variant='ghost' className='h-auto gap-2 rounded-xl p-1.5' />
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
        <span
          className={
            isHeader
              ? 'hidden min-w-0 text-left leading-tight md:grid'
              : 'grid min-w-0 flex-1 text-left text-[15px] leading-tight group-data-[collapsible=icon]:hidden'
          }
        >
          <span
            className={
              isHeader
                ? 'max-w-36 truncate text-sm font-semibold'
                : 'max-w-36 truncate text-[15px] font-semibold'
            }
          >
            {user.name}
          </span>
          <span
            className={
              isHeader
                ? 'text-muted-foreground mt-0.5 truncate text-xs'
                : 'text-muted-foreground mt-0.5 truncate text-[13px]'
            }
          >
            {t(user.isDemo ? 'auth.demoAccount' : 'auth.signedIn')}
          </span>
        </span>
        {!isHeader && (
          <Icons.chevronsDown className='ml-auto size-4 group-data-[collapsible=icon]:hidden' />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className='min-w-64 rounded-lg'
        side={isHeader || isMobile ? 'bottom' : 'right'}
        align='end'
        sideOffset={8}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className='space-y-1 px-2 py-2 font-normal'>
            <p className='font-semibold'>{user.name}</p>
            <p className='text-muted-foreground text-xs'>{user.email}</p>
            <p className='text-muted-foreground text-xs'>{user.role}</p>
            <p className='text-primary flex items-center gap-1 text-xs'>
              <Icons.circleCheck className='size-3' />
              {t('auth.signedIn')}
              {user.isDemo ? ` · ${t('auth.demoAccount')}` : ''}
            </p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            render={
              <Link href='/dashboard/notifications' aria-label={t('account.notifications')} />
            }
          >
            <Icons.notification />
            {t('account.notifications')}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isLoading} onClick={() => void handleLogout()}>
            <Icons.logout />
            {t(isLoading ? 'auth.signingOut' : 'auth.signOut')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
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
