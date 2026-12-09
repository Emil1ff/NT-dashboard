'use client';

import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { TabsList } from '@shared/components/ui/Tabs';

export function ManagementPageTabs({ children }: { children: ReactNode }) {
  return (
    <div className='shrink-0 overflow-x-auto border-b'>
      <TabsList
        variant='line'
        className='min-w-max justify-start px-0 pt-0 pb-1 group-data-horizontal/tabs:h-auto [&>[data-slot=tabs-trigger]]:h-auto [&>[data-slot=tabs-trigger]]:rounded-none [&>[data-slot=tabs-trigger]]:px-4 [&>[data-slot=tabs-trigger]]:py-2.5'
      >
        {children}
      </TabsList>
    </div>
  );
}

export function ManagementListToolbar({
  createLabel,
  onCreate,
  refreshing,
  onRefresh
}: {
  createLabel?: string;
  onCreate?: () => void;
  refreshing: boolean;
  onRefresh: () => Promise<void>;
}) {
  const { t } = useI18n();

  async function refresh() {
    try {
      await onRefresh();
      toast.success(t('management.form.refreshed'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    }
  }

  return (
    <DataTableActionGroup>
      {onCreate && (
        <Button type='button' onClick={onCreate}>
          <Icons.add data-icon='inline-start' aria-hidden='true' />
          {createLabel ?? t('management.action.create')}
        </Button>
      )}
      <Button type='button' variant='outline' disabled={refreshing} onClick={() => void refresh()}>
        <Icons.refresh
          data-icon='inline-start'
          className={refreshing ? 'motion-safe:animate-spin' : undefined}
          aria-hidden='true'
        />
        {t('management.action.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}

export function ManagementRowMenu({ children }: { children: ReactNode }) {
  const { t } = useI18n();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' className='shadow-xs' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('customer.actions.title')}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuGroup>{children}</DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
