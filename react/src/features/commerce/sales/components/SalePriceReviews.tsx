'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, useQueryState } from 'nuqs';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
import { usePosBranch } from '@core/layout/PosBranchGate';
import PageContainer from '@core/layout/PageContainer';
import { useListRequest } from '@shared/hooks/useListRequest';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { useAppForm } from '@shared/lib/form';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { decideSalePriceApproval, getSalePriceReviews } from '@services/api/sales/salesApi';
import type { SalePriceReview } from '@services/api/sales/salesTypes';
import { priceDecisionSchema } from '../schemas/priceApprovalSchema';

const statuses = ['pending', 'approved', 'rejected', 'consumed', 'expired'] as const;

export function SalePriceReviews() {
  const { t } = useI18n();
  const { can, canNavigate } = useAccess();
  const { selectedBranch } = usePosBranch();
  const canList = canNavigate('invoices.price_approvals');
  const canReport = can('invoice_create_edit.price_approval.report');
  const canReview = (['view', 'approve', 'reject', 'request'] as const).some((action) =>
    can(`invoice_create_edit.price_approval.${action}`)
  );
  const [showReport, setShowReport] = useState(false);
  const report = canReport && (!canReview || showReport);
  const [status, setStatus] = useState('');
  const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [perPage] = useQueryState('perPage', parseAsInteger.withDefault(20));
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [review, setReview] = useState<SalePriceReview | null>(null);
  const columns = reviewColumns(t, setReview);
  const { query: tableQuery } = useListRequest(columns, 20);
  const query = useQuery({
    queryKey: [
      'sale-price-reviews',
      selectedBranch.id,
      page,
      perPage,
      status,
      report,
      fromDate,
      toDate,
      tableQuery
    ],
    queryFn: ({ signal }) =>
      getSalePriceReviews(page, signal, status, report, fromDate, toDate, perPage, tableQuery),
    enabled: canList,
    retry: false
  });
  const title = t(report ? 'sales.approval.report' : 'sales.approval.title');

  return (
    <PageContainer pageTitle={title} access={canList} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col gap-3'>
        <div className='flex flex-wrap items-end gap-2'>
          {canReport && canReview && (
            <Button
              variant='outline'
              onClick={() => {
                setShowReport(!report);
                void setPage(1);
              }}
            >
              {t(report ? 'sales.approval.title' : 'sales.approval.report')}
            </Button>
          )}
          {!report && (
            <select
              aria-label={t('sales.approval.statusLabel')}
              className='h-9 rounded-md border bg-background px-2 text-sm'
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                void setPage(1);
              }}
            >
              <option value=''>{t('sales.approval.all')}</option>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {t(`sales.approval.status.${value}`)}
                </option>
              ))}
            </select>
          )}
          <label className='grid gap-1 text-sm'>
            {t('sales.approval.from')}
            <Input
              type='date'
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => {
                setFromDate(event.target.value);
                void setPage(1);
              }}
            />
          </label>
          <label className='grid gap-1 text-sm'>
            {t('sales.approval.to')}
            <Input
              type='date'
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => {
                setToDate(event.target.value);
                void setPage(1);
              }}
            />
          </label>
        </div>
        <DataListTable<SalePriceReview>
          ariaLabel={title}
          fillRows
          loading={query.isPending}
          error={query.error?.message}
          onRetry={() => void query.refetch()}
          options={{
            data: query.data?.data ?? [],
            columns,
            mode: 'server',
            shallow: true,
            pageCount: query.data?.last_page ?? 1,
            initialState: {
              pagination: { pageIndex: 0, pageSize: perPage },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
        />
      </div>
      {review && (
        <ApprovalDetails
          review={review}
          onClose={() => setReview(null)}
          onChanged={() => {
            setReview(null);
            void query.refetch().then((result) => {
              if (result.data && page > result.data.last_page) void setPage(result.data.last_page);
            });
          }}
        />
      )}
    </PageContainer>
  );
}

function ApprovalDetails({
  review,
  onClose,
  onChanged
}: {
  review: SalePriceReview;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { locale, t } = useI18n();
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(note: string) {
    if (!review.fingerprint || !action || saving) return;
    setSaving(true);
    setError('');
    try {
      await decideSalePriceApproval(review.id, action, review.fingerprint, note);
      toast.success(t('sales.approval.saved'));
      onChanged();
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
        className='max-h-[90dvh] gap-0 overflow-hidden p-0 sm:max-w-3xl'
        showCloseButton={!saving}
      >
        <DialogHeader className='border-b px-5 py-4'>
          <DialogTitle>
            {t('sales.approval.title')} #{review.id}
          </DialogTitle>
          <DialogDescription>
            {[review.requested_by?.name, review.warehouse?.name].filter(Boolean).join(' · ')}
          </DialogDescription>
        </DialogHeader>
        <div className='max-h-[65dvh] space-y-3 overflow-auto px-5 py-4 text-sm'>
          <Badge variant='secondary'>{t(`sales.approval.status.${review.status}`)}</Badge>
          {review.reason && <p>{review.reason}</p>}
          <ul className='divide-y rounded-md border'>
            {review.lines.map((line, index) => (
              <li key={index} className='flex flex-wrap items-center justify-between gap-2 p-2'>
                <span>
                  {line.product_name} × {line.quantity}
                </span>
                <span className='tabular-nums'>
                  {formatCurrency(locale, line.effective_unit_price)}
                </span>
                {line.cost_price != null && (
                  <span className='text-muted-foreground'>
                    {t('sales.approval.cost')} {formatCurrency(locale, line.cost_price)}
                  </span>
                )}
                {line.profit != null && (
                  <span className='text-muted-foreground'>
                    {t('sales.approval.profit')} {formatCurrency(locale, line.profit)}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {review.totals?.total_loss != null && (
            <p>
              {t('sales.approval.loss')} {formatCurrency(locale, review.totals.total_loss)}
            </p>
          )}
          {review.totals?.total_profit != null && (
            <p>
              {t('sales.approval.profit')} {formatCurrency(locale, review.totals.total_profit)}
            </p>
          )}
          {review.remaining_loss != null && (
            <p>
              {t('sales.approval.remainingLoss')} {formatCurrency(locale, review.remaining_loss)}
            </p>
          )}
          {review.invoice_id && (
            <p>
              {t('sales.details', { invoice: review.invoice_id })} ·{' '}
              {review.consumed_at?.slice(0, 10)}
            </p>
          )}
          {review.decided_by && (
            <p>
              {review.decided_by.name} · {review.decided_at?.slice(0, 10)}
            </p>
          )}
          {review.decision_note && <p className='text-muted-foreground'>{review.decision_note}</p>}
          {error && (
            <p className='text-destructive' role='alert'>
              {error}
            </p>
          )}
          {action && (
            <DecisionForm
              key={action}
              required={action === 'reject'}
              saving={saving}
              onCancel={() => setAction(null)}
              onSave={save}
            />
          )}
        </div>
        <DialogFooter className='m-0 rounded-none border-t bg-background px-5 py-3'>
          {!action && review.can_approve && (
            <Button onClick={() => setAction('approve')}>{t('sales.approval.approve')}</Button>
          )}
          {!action && review.can_reject && (
            <Button variant='outline' onClick={() => setAction('reject')}>
              {t('sales.approval.reject')}
            </Button>
          )}
          <Button variant='outline' disabled={saving} onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DecisionForm({
  required,
  saving,
  onCancel,
  onSave
}: {
  required: boolean;
  saving: boolean;
  onCancel: () => void;
  onSave: (note: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const form = useAppForm({
    defaultValues: { note: '' },
    validators: { onSubmit: priceDecisionSchema(required) },
    onSubmit: async ({ value }) => onSave(value.note.trim())
  });
  return (
    <form
      className='space-y-2'
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField
        name='note'
        children={(field) => (
          <field.TextareaField
            label={t('sales.approval.reason')}
            rows={2}
            maxLength={1000}
            required={required}
          />
        )}
      />
      <div className='flex gap-2'>
        <Button type='button' size='sm' variant='outline' disabled={saving} onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button
          type='submit'
          size='sm'
          variant={required ? 'destructive' : 'default'}
          disabled={saving}
        >
          {t(required ? 'sales.approval.reject' : 'sales.approval.approve')}
        </Button>
      </div>
    </form>
  );
}

function reviewColumns(
  t: (key: TranslationKey) => string,
  setReview: (row: SalePriceReview) => void
): ColumnDef<DataTableFeatures, SalePriceReview>[] {
  const column = (
    accessorKey: string,
    header: TranslationKey
  ): ColumnDef<DataTableFeatures, SalePriceReview> => ({
    accessorKey,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(header)} />,
    enableColumnFilter: true,
    meta: { label: t(header), variant: 'text' as const }
  });
  return [
    { accessorKey: 'id', header: 'ID', enableSorting: false, enableHiding: false },
    column('requested_by.name', 'sales.approval.requester'),
    column('warehouse.name', 'documentEditor.field.warehouse'),
    {
      accessorKey: 'status',
      header: t('sales.approval.statusLabel'),
      enableSorting: false,
      cell: ({ row }) => (
        <Badge variant='secondary'>{t(`sales.approval.status.${row.original.status}`)}</Badge>
      )
    },
    {
      accessorKey: 'created_at',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('documentEditor.field.date')} />
      ),
      cell: ({ row }) => row.original.created_at?.slice(0, 10)
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <Button size='sm' variant='outline' onClick={() => setReview(row.original)}>
          {t('customer.actions.view')}
        </Button>
      )
    }
  ];
}
