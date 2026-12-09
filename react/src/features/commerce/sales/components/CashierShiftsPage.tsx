import { useRef, useState } from 'react';
import { useStore } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, useQueryState } from 'nuqs';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { useListRequest } from '@shared/hooks/useListRequest';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { Textarea } from '@shared/components/ui/Textarea';
import { Spinner } from '@shared/components/ui/Spinner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { useAppForm } from '@shared/lib/form';
import {
  acceptCashierHandover,
  approveCashierVariance,
  correctCashierVariance,
  getCashierShift,
  getCashierShifts,
  type CashierShift
} from '@services/api/cashierShift/cashierShiftApi';
import { CloseCashierShiftDialog } from './CloseCashierShiftDialog';
import { cashierAmountPattern, shiftDecisionSchema } from '../schemas/cashierShiftSchema';

const states = ['open', 'closed', 'pending_approval'] as const;
const moneyFields = [
  'opening_amount',
  'expected_closing_amount',
  'counted_closing_amount',
  'variance_amount',
  'handover_amount'
] as const;
const moneyLabels = {
  opening_amount: 'cashierShift.opening',
  expected_closing_amount: 'cashierShift.expected',
  counted_closing_amount: 'cashierShift.counted',
  variance_amount: 'cashierShift.variance',
  handover_amount: 'cashierShift.handover'
} as const;

export function CashierShiftsPage() {
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [pageSize] = useQueryState('perPage', parseAsInteger.withDefault(20));
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<number>();
  const columns = shiftColumns(t, setSelected);
  const { query: tableQuery } = useListRequest(columns, 20);
  const shifts = useQuery({
    queryKey: ['cashier-shifts', selectedBranch.id, page, pageSize, status, tableQuery],
    queryFn: ({ signal }) =>
      getCashierShifts(Math.max(1, page), pageSize, status || undefined, signal, tableQuery)
  });

  return (
    <PageContainer
      pageTitle={t('navigation.Kassa növbələri')}
      scrollMode='contained'
      pageHeaderAction={
        <div className='flex flex-wrap items-end gap-2'>
          <Field>
            <FieldLabel htmlFor='shift-state'>{t('customer.field.status')}</FieldLabel>
            <select
              id='shift-state'
              className='h-9 rounded-md border bg-background px-2 text-sm'
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                void setPage(1);
              }}
            >
              <option value=''>{t('cashierShift.all')}</option>
              {states.map((state) => (
                <option key={state} value={state}>
                  {t(`cashierShift.status.${state}`)}
                </option>
              ))}
            </select>
          </Field>
          <Button
            variant='outline'
            disabled={shifts.isFetching}
            onClick={() => void shifts.refetch()}
          >
            {t('customer.toolbar.refresh')}
          </Button>
        </div>
      }
    >
      <DataListTable<CashierShift>
        ariaLabel={t('navigation.Kassa növbələri')}
        fillRows
        loading={shifts.isPending}
        error={shifts.error?.message}
        onRetry={() => void shifts.refetch()}
        options={{
          data: shifts.data?.items ?? [],
          columns,
          mode: 'server',
          shallow: true,
          pageCount: shifts.data?.lastPage ?? 1,
          initialState: {
            pagination: { pageIndex: 0, pageSize },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
      />
      {selected !== undefined && (
        <ShiftDetails
          key={selected}
          id={selected}
          branch={selectedBranch.id}
          onClose={() => setSelected(undefined)}
          onChanged={() => void shifts.refetch()}
        />
      )}
    </PageContainer>
  );
}

function ShiftDetails({
  id,
  branch,
  onClose,
  onChanged
}: {
  id: number;
  branch: number;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { locale, t } = useI18n();
  const info = useQuery({
    queryKey: ['cashier-shift', branch, id],
    queryFn: ({ signal }) => getCashierShift(id, signal)
  });
  const [action, setAction] = useState<'close' | 'accept' | 'approve' | 'correct'>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const correction = useRef<{ payload: string; key: string } | null>(null);
  const busy = useRef(false);
  const form = useAppForm({
    defaultValues: { amount: '', note: '', funding: false },
    validators: { onSubmit: shiftDecisionSchema },
    onSubmit: ({ value }) => submit(value.amount, value.note, value.funding)
  });
  const { amount, note, funding } = useStore(form.store, (state) => state.values);
  const shift = info.data?.shift;
  const allowed = info.data?.allowed;
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'AZN' });
  const validCorrection =
    cashierAmountPattern.test(amount.trim().replace(',', '.')) &&
    Number(amount.replace(',', '.')) > 0 &&
    note.trim() !== '';

  function updated() {
    setAction(undefined);
    setError('');
    onChanged();
    void info.refetch();
  }

  async function submit(recoveredAmount: string, reason: string, fundFromBranch: boolean) {
    if (busy.current || !shift) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      if (action === 'accept' && shift.handover_id) await acceptCashierHandover(shift.handover_id);
      if (action === 'approve' && allowed?.approve)
        await approveCashierVariance(id, reason, fundFromBranch);
      if (action === 'correct' && allowed?.correct && validCorrection) {
        const normalizedAmount = recoveredAmount.trim().replace(',', '.');
        const payload = JSON.stringify([normalizedAmount, reason]);
        if (correction.current?.payload !== payload)
          correction.current = { payload, key: crypto.randomUUID() };
        await correctCashierVariance(id, normalizedAmount, reason, correction.current.key);
      }
      updated();
      toast.success(t('cashierShift.saved'));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  if (action === 'close') {
    return (
      <CloseCashierShiftDialog
        id={id}
        canWriteNote={allowed?.closing_note === true}
        onClose={() => setAction(undefined)}
        onSaved={updated}
      />
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy.current) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('cashierShift.details')}</DialogTitle>
          <DialogDescription>
            #{id}
            {shift && ` · ${t(`cashierShift.status.${shift.status}`)}`}
          </DialogDescription>
        </DialogHeader>
        {info.isPending && <Spinner />}
        {info.error && (
          <p role='alert' className='text-sm text-destructive'>
            {info.error.message}
          </p>
        )}
        {shift && !action && (
          <>
            <dl className='grid grid-cols-2 gap-3 text-sm'>
              {moneyFields.map((field) =>
                shift[field] == null ? null : (
                  <div key={field} className='rounded-lg border p-3'>
                    <dt className='text-muted-foreground'>{t(moneyLabels[field])}</dt>
                    <dd className='font-semibold tabular-nums'>
                      {currency.format(Number(shift[field]))}
                    </dd>
                  </div>
                )
              )}
            </dl>
            {shift.closing_note && <p className='text-sm'>{shift.closing_note}</p>}
            <DialogFooter className='flex-wrap gap-2'>
              {allowed?.close && (
                <Button onClick={() => setAction('close')}>{t('cashierShift.close')}</Button>
              )}
              {shift.handover_id && (
                <Button onClick={() => setAction('accept')}>{t('cashierShift.accept')}</Button>
              )}
              {allowed?.approve && (
                <Button variant='outline' onClick={() => setAction('approve')}>
                  {t('cashierShift.approve')}
                </Button>
              )}
              {allowed?.correct && (
                <Button variant='outline' onClick={() => setAction('correct')}>
                  {t('cashierShift.correct')}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
        {action && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void form.handleSubmit();
            }}
            className='space-y-3'
          >
            {action === 'correct' && (
              <Field>
                <FieldLabel htmlFor='shift-recovery'>{t('cashierShift.recovered')}</FieldLabel>
                <Input
                  required
                  id='shift-recovery'
                  inputMode='decimal'
                  value={amount}
                  onChange={(event) => form.setFieldValue('amount', event.target.value)}
                />
              </Field>
            )}
            {action !== 'accept' && (
              <Field>
                <FieldLabel htmlFor='shift-variance-note'>{t('cashierShift.note')}</FieldLabel>
                <Textarea
                  id='shift-variance-note'
                  required={action === 'correct'}
                  maxLength={1000}
                  value={note}
                  onChange={(event) => form.setFieldValue('note', event.target.value)}
                />
              </Field>
            )}
            {action === 'approve' && allowed?.branch_funding && (
              <label className='flex items-center gap-2 text-sm'>
                <input
                  type='checkbox'
                  checked={funding}
                  onChange={(event) => form.setFieldValue('funding', event.target.checked)}
                />
                {t('cashierShift.branchFunding')}
              </label>
            )}
            {error && (
              <p role='alert' className='text-sm text-destructive'>
                {error}
              </p>
            )}
            <DialogFooter>
              <Button
                variant='outline'
                type='button'
                disabled={saving}
                onClick={() => {
                  setError('');
                  setAction(undefined);
                }}
              >
                {t('common.cancel')}
              </Button>
              <Button type='submit' disabled={saving || (action === 'correct' && !validCorrection)}>
                {t(`cashierShift.${action}`)}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function shiftColumns(
  t: ReturnType<typeof useI18n>['t'],
  setSelected: (id: number) => void
): ColumnDef<DataTableFeatures, CashierShift>[] {
  return [
    { accessorKey: 'id', header: 'ID', enableHiding: false },
    {
      accessorKey: 'cashier_name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('cashierShift.cashier')} />
      ),
      enableColumnFilter: true,
      meta: { label: t('cashierShift.cashier'), variant: 'text' },
      cell: ({ row }) => row.original.cashier_name ?? '—'
    },
    {
      accessorKey: 'opened_at',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('cashierShift.opened')} />
      ),
      cell: ({ row }) => row.original.opened_at ?? '—'
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      cell: ({ row }) => (
        <Badge variant='outline'>{t(`cashierShift.status.${row.original.status}`)}</Badge>
      )
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      cell: ({ row }) => (
        <Button variant='outline' size='sm' onClick={() => setSelected(row.original.id)}>
          {t('cashierShift.details')}
        </Button>
      )
    }
  ];
}
