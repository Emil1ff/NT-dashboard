'use client';

import Link from 'next/link';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import { NavUser } from '@core/navigation/NavUser';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@shared/components/ui/Sidebar';

export function UserNav({ variant = 'sidebar' }: { variant?: 'sidebar' | 'header' }) {
  const user = useAppSelector(selectCurrentUser);
  const { t } = useI18n();
  if (user) return <NavUser variant={variant} user={{ ...user, avatar: user.avatarUrl }} />;
  if (variant === 'header')
    return (
      <Button nativeButton={false} render={<Link href='/login' aria-label={t('auth.signIn')} />}>
        <Icons.login />
        {t('auth.signIn')}
      </Button>
    );
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          render={<Link href='/login' aria-label={t('auth.signIn')} />}
          tooltip={t('auth.signIn')}
          className='text-[15px]'
        >
          <Icons.login />
          <span>{t('auth.signIn')}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
