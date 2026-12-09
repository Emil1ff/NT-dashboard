'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency } from '@core/i18n/i18n';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import {
  getSalesRepresentativeDetail,
  type RepresentativeHistoryPage
} from '@services/api/management/sales-representatives/salesRepresentativeApi';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { useAppForm } from '@shared/lib/form';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@shared/components/ui/Table';
import { representativeHistoryFilterSchema } from '../schemas/salesRepresentativeSchema';
import { RepresentativeBonusPaymentDialog } from './RepresentativeBonusPaymentDialog';

const emptyFilters = { date_from: '', date_to: '', warehouse_id: '' };

export function SalesRepresentativeDetailDialog({
  id,
  open,
  onOpenChange
}: {
  id: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, locale } = useI18n();
  const { access, can } = useAccess();
  const actor = useAppSelector(selectCurrentUser)?.id;
  const [filters, setFilters] = useState(emptyFilters);
  const [bonusesPage, setBonusesPage] = useState(1);
  const [paymentsPage, setPaymentsPage] = useState(1);
  const [paymentAction, setPaymentAction] = useState<'create' | number>();
  const filterForm = useAppForm({
    defaultValues: emptyFilters,
    validators: { onSubmit: representativeHistoryFilterSchema },
    onSubmit: ({ value }) => {
      setBonusesPage(1);
      setPaymentsPage(1);
      setFilters(value);
    }
  });
  const query = useQuery({
    queryKey: [
      'sale-representative-detail',
      actor,
      access.branch_id,
      access.permissions,
      id,
      filters,
      bonusesPage,
      paymentsPage
    ],
    queryFn: ({ signal }) =>
      getSalesRepresentativeDetail(
        id,
        {
          date_from: filters.date_from || undefined,
          date_to: filters.date_to || undefined,
          warehouse_id: filters.warehouse_id || undefined,
          bonuses_page: bonusesPage,
          payments_page: paymentsPage
        },
        signal
      ),
    enabled: open,
    retry: false
  });
  const data = query.data;
  const rep = data?.representative;
  const warehouses = data?.warehouses ?? [];
  const money = (value: string | number | null | undefined) =>
    value == null ? value : formatCurrency(locale, Number(value));
  const canPay =
    can('sale_representative_bonus_payments.create') &&
    Number(data?.payment_summary?.balance) > 0 &&
    !Object.values(filters).some(Boolean);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-5xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{rep?.name || t('management.salesRepresentatives.detailTitle')}</DialogTitle>
          <DialogDescription>{t('management.salesRepresentatives.description')}</DialogDescription>
        </DialogHeader>
        <form
          className='flex flex-wrap items-end gap-3 border-b px-6 py-4'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void filterForm.handleSubmit();
          }}
        >
          <div className='flex flex-wrap items-end gap-3'>
            <filterForm.AppField
              name='date_from'
              children={(field) => <field.TextField label={t('salesReport.from')} type='date' />}
            />
            <filterForm.AppField
              name='date_to'
              children={(field) => <field.TextField label={t('salesReport.to')} type='date' />}
            />
            {warehouses.length > 0 && (
              <filterForm.AppField
                name='warehouse_id'
                children={(field) => (
                  <field.SelectField
                    label={t('sales.warehouse')}
                    options={[
                      { value: '', label: t('salesReport.warehouse.all') },
                      ...warehouses.map((warehouse) => ({
                        value: String(warehouse.id),
                        label: warehouse.name
                      }))
                    ]}
                  />
                )}
              />
            )}
          </div>
          <Button type='submit'>{t('common.apply')}</Button>
          <Button
            type='button'
            variant='outline'
            onClick={() => {
              filterForm.reset();
              setFilters(emptyFilters);
              setBonusesPage(1);
              setPaymentsPage(1);
            }}
          >
            {t('table.clearFilters')}
          </Button>
        </form>
        <div className='min-h-0 space-y-5 overflow-y-auto px-6 py-4'>
          {query.isPending && (
            <p role='status' className='text-sm text-muted-foreground'>
              {t('common.loading')}
            </p>
          )}
          {query.isError && (
            <p role='alert' className='text-sm text-destructive'>
              {query.error.message}
            </p>
          )}
          {data && (
            <>
              <dl className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
                {(
                  [
                    [t('management.table.email'), rep?.email],
                    [
                      t('management.table.bonusMethod'),
                      rep?.bonus_method == null
                        ? undefined
                        : t(
                            rep.bonus_method === 2
                              ? 'management.bonus.staged'
                              : 'management.bonus.flat'
                          )
                    ],
                    [t('management.table.bonusPercent'), percent(rep?.bonus_percent)],
                    [t('marketing.cards.assign.tierBase'), percent(rep?.bonus_percent_tier_base)],
                    [t('management.salesRepresentatives.bonusCount'), data.bonus_count],
                    [
                      t('management.salesRepresentatives.earned'),
                      money(data.payment_summary?.earned ?? data.bonus_amount)
                    ],
                    [t('management.salesRepresentatives.paid'), money(data.payment_summary?.paid)],
                    [
                      t('management.salesRepresentatives.balance'),
                      money(data.payment_summary?.balance)
                    ]
                  ] as const
                )
                  .filter(([, value]) => value != null)
                  .map(([label, value]) => (
                    <div key={label} className='rounded-lg border bg-card p-3'>
                      <dt className='text-sm text-muted-foreground'>{label}</dt>
                      <dd className='mt-1 break-words font-semibold tabular-nums'>{value}</dd>
                    </div>
                  ))}
              </dl>
              {Boolean(rep?.bonus_tiers?.length) && (
                <RepresentativeHistory
                  title={t('management.table.bonusStages')}
                  page={{
                    data: (rep?.bonus_tiers ?? []).map((tier, index) => ({
                      ...tier,
                      id: index
                    })),
                    current_page: 1,
                    last_page: 1
                  }}
                  columns={[
                    {
                      label: t('management.bonus.minimum'),
                      value: (tier) => money(tier.min)
                    },
                    {
                      label: t('management.bonus.maximum'),
                      value: (tier) => money(tier.max)
                    },
                    {
                      label: t('management.table.bonusPercent'),
                      value: (tier) => percent(tier.percent)
                    }
                  ]}
                />
              )}
              {data.bonuses && (
                <RepresentativeHistory
                  title={t('management.salesRepresentatives.bonusHistory')}
                  page={data.bonuses}
                  onPage={setBonusesPage}
                  columns={[
                    { label: t('sales.date'), value: (row) => row.date },
                    {
                      label: t('sales.invoiceNumber'),
                      value: (row) => row.invoice_id
                    },
                    {
                      label: t('sales.warehouse'),
                      value: (row) =>
                        row.warehouse === undefined ? undefined : (row.warehouse?.name ?? null)
                    },
                    {
                      label: t('sales.customer'),
                      value: (row) =>
                        row.customer === undefined
                          ? undefined
                          : row.customer
                            ? [row.customer.first_name, row.customer.last_name]
                                .filter(Boolean)
                                .join(' ')
                            : null
                    },
                    {
                      label: t('management.salesRepresentatives.invoicePaid'),
                      value: (row) => money(row.total_paid)
                    },
                    {
                      label: t('management.salesRepresentatives.earned'),
                      value: (row) => money(row.amount)
                    }
                  ]}
                />
              )}
              {data.payments && (
                <RepresentativeHistory
                  title={t('management.salesRepresentatives.paymentHistory')}
                  page={data.payments}
                  onPage={setPaymentsPage}
                  onCancel={
                    can('sale_representative_bonus_payments.cancel') ? setPaymentAction : undefined
                  }
                  action={
                    canPay && (
                      <Button onClick={() => setPaymentAction('create')}>
                        {t('management.salesRepresentatives.pay')}
                      </Button>
                    )
                  }
                  columns={[
                    {
                      label: t('sales.date'),
                      value: (row) => row.payment_date
                    },
                    {
                      label: t('management.salesRepresentatives.paid'),
                      value: (row) => money(row.amount)
                    },
                    {
                      label: t('sales.paymentType'),
                      value: (row) => row.payment_method && t(`sales.payment.${row.payment_method}`)
                    },
                    {
                      label: t('sales.warehouse'),
                      value: (row) =>
                        row.warehouse_id == null
                          ? row.warehouse_id
                          : (warehouses.find((warehouse) => warehouse.id === row.warehouse_id)
                              ?.name ?? row.warehouse_id)
                    },
                    {
                      label: t('management.salesRepresentatives.reference'),
                      value: (row) => row.reference
                    },
                    { label: t('sales.note'), value: (row) => row.note },
                    {
                      label: t('management.table.status'),
                      value: (row) =>
                        row.status && t(`management.salesRepresentatives.${row.status}`)
                    },
                    {
                      label: t('management.salesRepresentatives.paidBy'),
                      value: (row) => row.created_by
                    },
                    {
                      label: t('management.salesRepresentatives.cancellationReason'),
                      value: (row) => row.cancellation_note
                    }
                  ]}
                />
              )}
            </>
          )}
        </div>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
        </DialogFooter>
        {paymentAction !== undefined && (
          <RepresentativeBonusPaymentDialog
            id={id}
            action={paymentAction}
            warehouses={warehouses}
            onClose={() => setPaymentAction(undefined)}
            onSaved={() => void query.refetch()}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RepresentativeHistory<T extends { id: number; can_cancel?: true }>({
  title,
  page,
  onPage,
  onCancel,
  columns,
  action
}: {
  title: string;
  page: RepresentativeHistoryPage<T>;
  columns: { label: string; value: (row: T) => React.ReactNode }[];
  action?: React.ReactNode;
  onCancel?: (id: number) => void;
  onPage?: (page: number) => void;
}) {
  const { t } = useI18n();
  const visible = columns.filter((column) =>
    page.data.some((row) => column.value(row) !== undefined)
  );
  const showActions = Boolean(onCancel && page.data.some((row) => row.can_cancel));
  return (
    <section className='rounded-lg border'>
      <div className='flex flex-wrap items-center justify-between gap-2 border-b p-3'>
        <h3 className='text-sm font-semibold'>{title}</h3>
        {action}
      </div>
      {visible.length || showActions ? (
        <Table>
          <TableHeader>
            <TableRow>
              {visible.map(({ label }) => (
                <TableHead key={label}>{label}</TableHead>
              ))}
              {showActions && <TableHead>{t('management.table.actions')}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {page.data.map((row) => (
              <TableRow key={row.id}>
                {visible.map(({ label, value }) => (
                  <TableCell key={label}>{value(row) ?? '—'}</TableCell>
                ))}
                {showActions && (
                  <TableCell>
                    {row.can_cancel && (
                      <Button variant='outline' size='sm' onClick={() => onCancel?.(row.id)}>
                        {t('management.salesRepresentatives.cancelPayment')}
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className='p-3 text-sm text-muted-foreground'>
          {t('management.salesRepresentatives.historyEmpty')}
        </p>
      )}
      {onPage && page.last_page > 1 && (
        <div className='flex items-center justify-end gap-3 border-t p-3'>
          <Button
            variant='outline'
            size='sm'
            disabled={page.current_page <= 1}
            onClick={() => onPage(page.current_page - 1)}
          >
            {t('common.previous')}
          </Button>
          <span className='text-xs tabular-nums'>
            {page.current_page} / {page.last_page}
          </span>
          <Button
            variant='outline'
            size='sm'
            disabled={page.current_page >= page.last_page}
            onClick={() => onPage(page.current_page + 1)}
          >
            {t('common.next')}
          </Button>
        </div>
      )}
    </section>
  );
}

function percent(value: string | number | null | undefined) {
  return value == null ? value : `${value}%`;
}
