'use client';

import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { ApiRecordDetailDialog } from '@shared/components/ApiRecordDetailDialog';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { getSaleDetail } from '@services/api/sales/salesApi';
import type { SaleRecord } from '@services/api/sales/salesTypes';

export function SaleDetailAction({ item }: { item: SaleRecord }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<unknown>(item);

  async function showDetail() {
    setOpen(true);
    setLoading(true);
    setError('');
    try {
      setDetail(await getSaleDetail(item.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('customer.actions.title')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuItem onClick={() => void showDetail()}>
            <Icons.eye />
            {t('customer.actions.view')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ApiRecordDetailDialog
        open={open}
        onOpenChange={setOpen}
        title={t('sales.details', { invoice: item.invoiceNumber })}
        record={detail}
        loading={loading}
        error={error}
      />
    </>
  );
}
