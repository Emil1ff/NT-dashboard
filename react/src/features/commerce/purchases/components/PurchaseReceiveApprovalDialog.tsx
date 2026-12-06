'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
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
import {
  approvePurchaseReceive,
  getPurchaseReceiveReview,
  getPurchaseReceiveSubmissions
} from '@services/api/purchase/purchaseApi';

export function PurchaseReceiveApprovalDialog({
  onApproved,
  onClose
}: {
  onApproved: () => void;
  onClose: () => void;
}) {
  const { locale, t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const list = useQuery({
    queryKey: ['purchase-receive-submissions', selectedBranch.id, page],
    queryFn: ({ signal }) => getPurchaseReceiveSubmissions(page, signal),
    retry: false
  });
  const review = useQuery({
    queryKey: ['purchase-receive-review', selectedBranch.id, selected],
    queryFn: ({ signal }) =>
      selected === null ? null : getPurchaseReceiveReview(selected, signal),
    enabled: selected !== null,
    retry: false
  });

  async function approve() {
    if (!review.data?.can_approve || saving) return;
    setSaving(true);
    setError('');
    try {
      await approvePurchaseReceive(review.data.id, review.data.preview.fingerprint);
      setSelected(null);
      const result = await list.refetch();
      if (result.data && page > result.data.last_page) setPage(result.data.last_page);
      toast.success(t('purchase.flow.approved'));
      onApproved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('common.error'));
      void review.refetch();
    } finally {
      setSaving(false);
    }
  }

  const pending = selected === null ? list.isPending : review.isPending;
  const problem = selected === null ? list.error : review.error;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!saving}
        className='max-h-[90dvh] gap-0 overflow-hidden p-0 sm:max-w-3xl'
      >
        <DialogHeader className='border-b px-5 py-4'>
          <DialogTitle>{t('purchase.flow.approvals')}</DialogTitle>
          <DialogDescription>
            {selected
              ? t('purchase.flow.receiptRequest', { id: selected })
              : t('purchase.flow.approvalHint')}
          </DialogDescription>
        </DialogHeader>
        <div className='max-h-[65dvh] min-h-32 space-y-3 overflow-auto px-5 py-4'>
          {pending && <p role='status'>{t('common.loading')}</p>}
          {problem && (
            <div className='space-y-2'>
              <p className='text-destructive' role='alert'>
                {problem.message}
              </p>
              <Button onClick={() => void (selected === null ? list.refetch() : review.refetch())}>
                {t('branch.retry')}
              </Button>
            </div>
          )}
          {error && (
            <p className='text-destructive' role='alert'>
              {error}
            </p>
          )}
          {selected === null && list.data && (
            <>
              {!list.data.data.length && (
                <p className='text-sm text-muted-foreground'>{t('purchase.flow.noApprovals')}</p>
              )}
              {list.data.data.map((item) => (
                <button
                  key={item.id}
                  type='button'
                  className='flex w-full justify-between rounded-lg border p-3 text-start text-sm hover:bg-muted'
                  onClick={() => {
                    setError('');
                    setSelected(item.id);
                  }}
                >
                  <span className='font-medium'>
                    {t('purchase.flow.receiptRequest', { id: item.id })}
                  </span>
                  <span className='text-muted-foreground'>{item.created_at.slice(0, 10)}</span>
                </button>
              ))}
              {list.data.last_page > 1 && (
                <div className='flex items-center justify-end gap-2'>
                  <Button
                    variant='outline'
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                    aria-label={t('purchase.flow.previousPage')}
                  >
                    ←
                  </Button>
                  <span className='text-sm'>
                    {page} / {list.data.last_page}
                  </span>
                  <Button
                    variant='outline'
                    disabled={page >= list.data.last_page}
                    onClick={() => setPage(page + 1)}
                    aria-label={t('purchase.flow.nextPage')}
                  >
                    →
                  </Button>
                </div>
              )}
            </>
          )}
          {selected !== null &&
            review.data?.preview.rows.map((row) => (
              <article
                key={row.purchase_item_id}
                className='space-y-2 rounded-lg border p-3 text-sm'
              >
                <h3 className='font-medium'>{row.product ?? '#' + row.purchase_item_id}</h3>
                <dl className='grid gap-2 sm:grid-cols-3'>
                  {row.quantity != null && (
                    <ReviewValue label={t('purchase.flow.receiveQuantity')} value={row.quantity} />
                  )}
                  {row.old_purchase_price != null && (
                    <ReviewValue
                      label={t('purchase.flow.previousPrice')}
                      value={formatCurrency(locale, row.old_purchase_price)}
                    />
                  )}
                  {row.new_purchase_price != null && (
                    <ReviewValue
                      label={t('purchase.flow.incomingPrice')}
                      value={formatCurrency(locale, row.new_purchase_price)}
                    />
                  )}
                  {row.stock_before != null && (
                    <ReviewValue label={t('purchase.flow.stockBefore')} value={row.stock_before} />
                  )}
                  {row.stock_after != null && (
                    <ReviewValue label={t('purchase.flow.stockAfter')} value={row.stock_after} />
                  )}
                </dl>
              </article>
            ))}
        </div>
        <DialogFooter className='m-0 rounded-none border-t bg-background px-5 py-3'>
          {selected !== null && (
            <Button
              variant='outline'
              disabled={saving}
              onClick={() => {
                setSelected(null);
                setError('');
              }}
            >
              {t('purchase.flow.backToApprovals')}
            </Button>
          )}
          {selected !== null && review.data?.can_approve && (
            <Button disabled={saving} onClick={() => void approve()}>
              {t('purchase.flow.approve')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReviewValue({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='font-medium tabular-nums'>{value}</dd>
    </div>
  );
}
