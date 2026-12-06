'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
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
import { getSalesReturnDetail, respondToSalesReturn } from '@services/api/salesReturn/salesReturnApi';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@shared/components/ui/Dialog';
import type {
  SalesReturnPageKind,
  SalesReturnRecord
} from '@services/api/salesReturn/salesReturnTypes';

export function SalesReturnDetailAction({
  item,
  kind,
  onChanged
}: {
  item: SalesReturnRecord;
  kind: SalesReturnPageKind;
  onChanged?: () => void;
}) {
  const { t } = useI18n();
  const { can } = useAccess();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<unknown>(item);
  const [decision, setDecision] = useState<'accept' | 'reject'>();
  const [saving, setSaving] = useState(false);
  const [decisionError, setDecisionError] = useState('');
  const busy = useRef(false);
  const canView = can(kind === 'requests' ? 'sales_return_request_detail.view' : 'sales_return_detail.view');
  const canAccept = kind === 'requests' && item.canAccept && can('sales_return_requests.accept');
  const canReject = kind === 'requests' && item.canReject && can('sales_return_requests.reject');

  async function showDetail() {
    setOpen(true);
    setLoading(true);
    setError('');
    try {
      setDetail(await getSalesReturnDetail(kind, item.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }

  async function respond() {
    if (!decision || busy.current) return;
    busy.current = true;
    setSaving(true);
    setDecisionError('');
    try {
      await respondToSalesReturn(item.id, decision);
      setDecision(undefined);
      onChanged?.();
      toast.success(t('returnFlow.responded'));
    } catch (reason) {
      setDecisionError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  if (!canView && !canAccept && !canReject) return null;

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis className='size-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          {canView && <DropdownMenuItem onClick={() => void showDetail()}>
            <Icons.eye className='mr-2 size-4' />
            {t('customer.actions.view')}
          </DropdownMenuItem>}
          {canAccept && <DropdownMenuItem onClick={() => setDecision('accept')}>{t('returnFlow.accept')}</DropdownMenuItem>}
          {canReject && <DropdownMenuItem onClick={() => setDecision('reject')}>{t('returnFlow.reject')}</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
      <ApiRecordDetailDialog
        open={open}
        onOpenChange={setOpen}
        title={t('salesReturns.details', { invoice: item.invoiceNumber })}
        record={detail}
        loading={loading}
        error={error}
      />
      {decision && <Dialog open onOpenChange={(next) => { if (!next && !busy.current) { setDecision(undefined); setDecisionError(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(`returnFlow.${decision}`)}</DialogTitle>
            <DialogDescription>{item.invoiceNumber || `#${item.id}`}</DialogDescription>
          </DialogHeader>
          {decisionError && <p role='alert' className='text-destructive'>{decisionError}</p>}
          <DialogFooter>
            <Button variant='outline' disabled={saving} onClick={() => { setDecision(undefined); setDecisionError(''); }}>{t('common.cancel')}</Button>
            <Button disabled={saving} onClick={() => void respond()}>{t(`returnFlow.${decision}`)}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>}
    </>
  );
}
