'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency } from '@core/i18n/i18n';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { deleteInvoicePayment, getInvoicePayments } from '@services/api/sales/salesApi';
import type { SaleRecord } from '@services/api/sales/salesTypes';

export function InvoicePaymentsDialog({
  invoice,
  onClose,
  onChanged
}: {
  invoice: SaleRecord;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { locale, t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const { can } = useAccess();
  const canDelete = can('invoice_detail.payment.delete');
  const [selected, setSelected] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const payments = useQuery({
    queryKey: ['invoice-payments', selectedBranch.id, invoice.id],
    queryFn: ({ signal }) => getInvoicePayments(invoice.id, signal),
    retry: false
  });

  async function remove() {
    if (!selected || !canDelete || saving) return;
    setSaving(true);
    setError('');
    try {
      await deleteInvoicePayment(selected);
      toast.success(t('sales.paymentHistory.removed'));
      onChanged();
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!saving}
        className='max-h-[90dvh] gap-0 overflow-hidden p-0 sm:max-w-2xl'
      >
        <DialogHeader className='border-b px-5 py-4'>
          <DialogTitle>{t('sales.paymentHistory.title')}</DialogTitle>
          <DialogDescription>
            {t('sales.details', { invoice: invoice.invoiceNumber || invoice.id })}
          </DialogDescription>
        </DialogHeader>
        <div className='max-h-[65dvh] min-h-32 space-y-3 overflow-auto px-5 py-4'>
          {payments.isPending && <p role='status'>{t('common.loading')}</p>}
          {payments.error && (
            <div className='space-y-2'>
              <p role='alert' className='text-sm text-destructive'>
                {payments.error.message}
              </p>
              <Button variant='outline' onClick={() => void payments.refetch()}>
                {t('branch.retry')}
              </Button>
            </div>
          )}
          {payments.data?.length === 0 && (
            <p className='text-sm text-muted-foreground'>{t('sales.paymentHistory.empty')}</p>
          )}
          {error && (
            <p className='text-sm text-destructive' role='alert'>
              {error}
            </p>
          )}
          {payments.data?.map((payment) => (
            <article key={payment.id} className='space-y-2 rounded-lg border p-3'>
              <div className='flex flex-wrap items-center justify-between gap-2 text-sm'>
                <div className='flex flex-wrap items-center gap-2'>
                  {payment.amount != null && (
                    <strong className='tabular-nums'>
                      {formatCurrency(locale, Number(payment.amount))}
                    </strong>
                  )}
                  {payment.payment_type && <span>{payment.payment_type}</span>}
                  {payment.date && <span className='text-muted-foreground'>{payment.date}</span>}
                </div>
                {canDelete && payment.id > 0 && selected !== payment.id && (
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled={saving}
                    onClick={() => {
                      setSelected(payment.id);
                      setError('');
                    }}
                  >
                    {t('sales.paymentHistory.delete')}
                  </Button>
                )}
              </div>
              {payment.notes && <p className='text-sm text-muted-foreground'>{payment.notes}</p>}
              {canDelete && selected === payment.id && (
                <div className='space-y-2 rounded-md border border-destructive/40 p-2'>
                  <p className='text-sm'>{t('sales.paymentHistory.confirm')}</p>
                  <div className='flex flex-wrap gap-2'>
                    <Button
                      size='sm'
                      disabled={saving}
                      variant='outline'
                      onClick={() => setSelected(null)}
                    >
                      {t('common.cancel')}
                    </Button>
                    <Button
                      size='sm'
                      variant='destructive'
                      disabled={saving}
                      onClick={() => void remove()}
                    >
                      {t('sales.paymentHistory.delete')}
                    </Button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
        <DialogFooter className='m-0 rounded-none border-t bg-background px-5 py-3'>
          <Button variant='outline' disabled={saving} onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
