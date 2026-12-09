'use client';

import { useEffect, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs';
import PageContainer from '@core/layout/PageContainer';
import { useAccess } from '@core/access/AccessProvider';
import { businessResourcePermissions } from '@core/access/accessConfig';
import { useI18n } from '@core/i18n/I18nProvider';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useListRequest } from '@shared/hooks/useListRequest';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent } from '@shared/components/ui/Card';
import { Input } from '@shared/components/ui/Input';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { record, type PosRecord } from '@services/api/pos/posPayload';
import {
  deleteBusinessModuleResource,
  getBusinessModuleSource,
  loadBusinessModule,
  loadBusinessModuleOptions,
  saveBusinessModuleResource,
  type BusinessModuleMetric
} from '@services/api/pos/businessModuleApi';
import { ExpenseCreateDialog, ExpenseEditDialog } from './ExpenseCreateDialog';
import { ExpenseDetailDialog } from './ExpenseDetailDialog';
import { deleteExpense } from '@services/api/accounting/accountingApi';
import { CashOperationCreator } from './CashOperationCreator';
import {
  canOpenFinancePayment,
  FinancePaymentAction,
  type FinancePaymentKind
} from './FinancePaymentAction';
import { useAppForm } from '@shared/lib/form';
import {
  emptyLiveResource,
  liveResourceSchema,
  type LiveResourceValues
} from '../schemas/liveResourceSchema';

function display(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? '✓' : '—';
  if (Array.isArray(value)) return value.map(display).join(', ');
  if (typeof value === 'object') {
    const item = record(value);
    return String(item.name ?? item.title ?? item.label ?? '—');
  }
  return String(value);
}

function label(key: string): string {
  return key.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const hiddenColumnKeys = new Set([
  'payload',
  'metadata',
  'meta',
  'action',
  'reload',
  'payment_invoice_id'
]);
const liabilityTypes = [
  ['customer_liabilities', 'customer_liabilities'],
  ['gift_card', 'gift_card_liability'],
  ['customer_card', 'bonus_liability'],
  ['customer_wallet', 'wallet_payables'],
  ['supplier_liability', 'supplier_liabilities'],
  ['expense_liability', 'expense_liabilities'],
  ['coupon_liability', 'coupon_liabilities'],
  ['sale_backorder', 'backorder_liabilities']
] as const;

function tableColumnKeys(configured: readonly string[], values: PosRecord[]): string[] {
  return Array.from(
    new Set([...configured, ...values.flatMap((item) => Object.keys(item))])
  ).filter((key) => !hiddenColumnKeys.has(key) && !key.startsWith('can_'));
}

interface LiveTableActions {
  saving: boolean;
  title: string;
  edit: string;
  remove: string;
  view?: string;
  expense?: boolean;
  onView?: (item: PosRecord) => void;
  onEdit?: (item: PosRecord) => void;
  onRemove?: (item: PosRecord) => void;
  payment?: { kind: FinancePaymentKind; onSaved: () => void };
}

const serverListFields: Record<string, readonly string[]> = {
  'cashbox/all-sales': ['reference', 'date', 'total'],
  'cashbox/receivables': ['reference', 'date', 'total_paid', 'status'],
  'cashbox/payables': ['type', 'barcode', 'balance', 'status'],
  'cash-operations': ['operation_date', 'direction', 'payment_type', 'amount', 'warehouse_id'],
  'expenses-categories': ['name', 'description', 'status'],
  expenses: ['title', 'date', 'notes', 'total'],
  countries: ['name', 'shortname', 'phonecode'],
  states: ['name', 'country_id'],
  cities: ['name', 'state_id'],
  'production-dashboard/logs': ['direction', 'scope', 'status', 'status_code', 'occurred_at'],
  'expired-products-report': ['batch', 'expiry_date', 'quantity']
};

const secondaryQueryKeys = {
  filterPrefix: 'secondary_',
  page: 'secondaryPage',
  perPage: 'secondaryPerPage',
  sort: 'secondarySort',
  joinOperator: 'secondaryJoinOperator'
};

function buildTableColumns(
  keys: string[],
  actions?: LiveTableActions,
  queryFields: readonly string[] = []
) {
  const columns = keys.map<ColumnDef<DataTableFeatures, PosRecord>>((key) => ({
    id: key,
    accessorFn: (item) => item[key],
    header: ({ column }) => <DataTableColumnHeader column={column} label={label(key)} />,
    cell: ({ row }) => {
      const value = display(row.original[key]);
      return (
        <span className='block max-w-80 truncate' title={value}>
          {value}
        </span>
      );
    },
    enableSorting: queryFields.includes(key),
    enableColumnFilter: queryFields.includes(key),
    meta: {
      label: label(key),
      variant:
        key === 'date' || key.endsWith('_date') || key.endsWith('_at')
          ? 'dateRange'
          : /amount|balance|count|quantity|total/.test(key)
            ? 'number'
            : 'text'
    }
  }));

  if (actions) {
    columns.push({
      id: 'actions',
      header: actions.title,
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <div className='flex justify-end gap-2'>
          {actions.payment && (
            <FinancePaymentAction
              kind={actions.payment.kind}
              row={row.original}
              onSaved={actions.payment.onSaved}
            />
          )}
          {actions.onView && row.original.can_view === true && (
            <Button size='sm' variant='outline' onClick={() => actions.onView?.(row.original)}>
              {actions.view}
            </Button>
          )}
          {actions.onEdit && (!actions.expense || row.original.can_edit === true) && (
            <Button
              size='sm'
              variant='outline'
              disabled={actions.saving}
              onClick={() => actions.onEdit?.(row.original)}
            >
              {actions.edit}
            </Button>
          )}
          {actions.onRemove && (!actions.expense || row.original.can_delete === true) && (
            <Button
              size='sm'
              variant='outline'
              disabled={actions.saving}
              onClick={() => actions.onRemove?.(row.original)}
            >
              {actions.remove}
            </Button>
          )}
        </div>
      ),
      meta: { label: actions.title }
    });
  }

  return columns;
}

function secondaryTitle(path: string): string {
  return path === 'cashbox/receivables' ? label('customer_receivables') : label('transactions');
}

export function LiveBusinessModulePage({ route, title }: { route: string; title: string }) {
  const { t } = useI18n();
  const { can, canNavigate } = useAccess();
  const source = getBusinessModuleSource(route);
  const isExpenses = route === '/dashboard/accounting/expenses';
  const canList = Boolean(source) && (!isExpenses || canNavigate('expenses'));
  const canCreateExpense = isExpenses && canNavigate('expenses.create');
  const canCreateCash = source?.path === 'cash-operations' && can('cash_operation_create.create');
  const permissions =
    businessResourcePermissions[source?.path as keyof typeof businessResourcePermissions];
  const canCreate = Boolean(permissions && can(permissions.create));
  const canUpdate = Boolean(permissions && can(permissions.update));
  const canDelete = Boolean(permissions && can(permissions.delete));
  const [items, setItems] = useState<PosRecord[]>([]);
  const [metrics, setMetrics] = useState<BusinessModuleMetric[]>([]);
  const [secondaryItems, setSecondaryItems] = useState<PosRecord[]>([]);
  const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [perPage] = useQueryState('perPage', parseAsInteger.withDefault(10));
  const [secondaryPage, setSecondaryPage] = useQueryState(
    'secondaryPage',
    parseAsInteger.withDefault(1)
  );
  const [secondaryPerPage] = useQueryState('secondaryPerPage', parseAsInteger.withDefault(10));
  const [fromDate, setFromDate] = useQueryState('from_date', parseAsString.withDefault(''));
  const [toDate, setToDate] = useQueryState('to_date', parseAsString.withDefault(''));
  const [warehouse, setWarehouse] = useQueryState('warehouse', parseAsString.withDefault(''));
  const [liabilityType, setLiabilityType] = useQueryState(
    'liability_type',
    parseAsString.withDefault('')
  );
  const [pages, setPages] = useState(1);
  const [secondaryPages, setSecondaryPages] = useState(1);
  const [error, setError] = useState('');
  const [responseKey, setResponseKey] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [expenseDetailId, setExpenseDetailId] = useState<number>();
  const [expenseEditId, setExpenseEditId] = useState<number>();
  const [editing, setEditing] = useState<PosRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [options, setOptions] = useState<PosRecord[]>([]);
  const [optionsRoute, setOptionsRoute] = useState('');
  const [saving, setSaving] = useState(false);
  const fields = source?.editableFields;
  const requestFromDate = source?.filters?.includes('from_date') ? fromDate : '';
  const requestToDate = source?.filters?.includes('to_date') ? toDate : '';
  const requestWarehouse = source?.filters?.includes('warehouse') ? warehouse : '';
  const canFilterLiabilities =
    source?.path === 'cashbox/payables' &&
    can('cashbox_payables.fields.liability_type_filter.view');
  const requestLiabilityType =
    canFilterLiabilities && liabilityTypes.some(([type]) => type === liabilityType)
      ? liabilityType
      : '';
  const liabilityColumns: Record<string, string[]> = {
    customer_liabilities: [
      'customer_name',
      'bonus_card_balance',
      'wallet_balance',
      'backorder_balance',
      'undelivered_sale_balance',
      'balance'
    ],
    supplier_liability: ['supplier_name', 'balance'],
    expense_liability: ['title', 'category_name', 'date', 'payment_type', 'balance'],
    sale_backorder: [
      'customer_name',
      'sale_reference',
      'reference',
      'reason',
      'date',
      'amount',
      'status'
    ]
  };
  const groupedPayables =
    source?.path === 'cashbox/payables' ? liabilityColumns[requestLiabilityType] : undefined;
  const queryFields = groupedPayables ?? serverListFields[source?.path ?? ''];
  const ledgerFields =
    source?.path === 'cashbox/payables'
      ? ['date', 'liability_type', 'direction', 'amount', 'balance_after']
      : source?.path === 'cashbox/receivables'
        ? ['customer_name', 'invoice_count', 'total', 'total_paid', 'due_amount']
        : [];
  const queryColumns = buildTableColumns(
    groupedPayables ?? [...(source?.columns ?? [])],
    undefined,
    queryFields
  );
  const ledgerColumns = buildTableColumns(
    [...(source?.secondaryColumns ?? [])],
    undefined,
    ledgerFields
  );
  const { query: secondaryQuery } = useListRequest(ledgerColumns, 10, secondaryQueryKeys);
  const ledgerSort = secondaryQuery?.list_sort;
  const ledgerFilters = secondaryQuery?.list_filters;
  const ledgerJoin = secondaryQuery?.list_join;
  const { query: tableQuery } = useListRequest(queryColumns, 10);
  const listSort = tableQuery?.list_sort;
  const listFilters = tableQuery?.list_filters;
  const listJoin = tableQuery?.list_join;
  const requestKey = JSON.stringify({
    route,
    listSort,
    listFilters,
    listJoin,
    ledgerSort,
    ledgerFilters,
    ledgerJoin,
    page,
    perPage,
    secondaryPage,
    secondaryPerPage,
    refresh,
    requestFromDate,
    requestToDate,
    requestWarehouse,
    requestLiabilityType
  });
  const responseIsCurrent = responseKey === requestKey;
  const loading = canList && !responseIsCurrent;
  const currentItems = responseIsCurrent ? items : [];
  const currentMetrics = responseIsCurrent ? metrics : [];
  const currentSecondaryItems = responseIsCurrent ? secondaryItems : [];
  const currentError = source
    ? responseIsCurrent
      ? error
      : ''
    : t('module.sourceMissing', { route });
  const currentOptions = optionsRoute === route ? options : [];
  const formApi = useAppForm({
    defaultValues: emptyLiveResource,
    validators: { onSubmit: liveResourceSchema },
    onSubmit: async ({ value }) => saveResource(value)
  });

  useEffect(() => {
    if (!source?.dependency || !(source.filters?.includes('warehouse') || canCreate || canUpdate)) {
      return;
    }
    const controller = new AbortController();
    loadBusinessModuleOptions(route, controller.signal)
      .then((values) => {
        if (controller.signal.aborted) return;
        setOptions(values);
        setOptionsRoute(route);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setOptions([]);
        setOptionsRoute(route);
      });
    return () => controller.abort();
  }, [route, source, canCreate, canUpdate]);

  useEffect(() => {
    if (!canList) return;
    const controller = new AbortController();
    loadBusinessModule(
      route,
      {
        page,
        perPage,
        secondaryPage,
        secondaryPerPage,
        filters: {
          list_sort: listSort,
          list_filters: listFilters,
          list_join: listJoin,
          secondary_list_sort: ledgerSort,
          secondary_list_filters: ledgerFilters,
          secondary_list_join: ledgerJoin,
          from_date: requestFromDate || undefined,
          to_date: requestToDate || undefined,
          warehouse: requestWarehouse || undefined,
          liability_type: requestLiabilityType || undefined
        }
      },
      controller.signal
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setItems(result.items);
        setMetrics(result.metrics);
        setSecondaryItems(result.secondaryItems);
        setPages(result.pages);
        setSecondaryPages(result.secondaryPages);
        setError('');
        setResponseKey(requestKey);
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setItems([]);
        setMetrics([]);
        setSecondaryItems([]);
        setPages(1);
        setSecondaryPages(1);
        setError(reason instanceof Error ? reason.message : String(reason));
        setResponseKey(requestKey);
      });
    return () => controller.abort();
  }, [
    route,
    canList,
    page,
    perPage,
    secondaryPage,
    secondaryPerPage,
    requestFromDate,
    requestToDate,
    requestWarehouse,
    requestLiabilityType,
    listSort,
    listFilters,
    listJoin,
    ledgerSort,
    ledgerFilters,
    ledgerJoin,
    requestKey
  ]);

  const columnKeys = tableColumnKeys(
    requestLiabilityType ? [] : (source?.columns ?? []),
    currentItems
  );
  const secondaryColumnKeys = tableColumnKeys(
    source?.secondaryColumns ?? [],
    currentSecondaryItems
  );

  function openForm(item: PosRecord | null) {
    if (item ? !canUpdate : !canCreate) return;
    setEditing(item);
    const values = Object.fromEntries(
      (fields ?? []).map((key) => [
        key,
        String(item?.[key === 'desc' ? 'description' : key] ?? (key === 'status' ? 'active' : ''))
      ])
    );
    setForm(values);
    formApi.reset({ ...emptyLiveResource, ...values });
    setShowForm(true);
  }

  async function saveResource(value: LiveResourceValues) {
    if (!source || !fields || (editing ? !canUpdate : !canCreate)) return;
    setSaving(true);
    try {
      await saveBusinessModuleResource(
        route,
        Object.fromEntries(fields.map((key) => [key, value[key as keyof LiveResourceValues]])),
        editing?.id as string | number | undefined
      );
      setShowForm(false);
      setRefresh((value) => value + 1);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: PosRecord) {
    if (
      !source ||
      !(isExpenses ? item.can_delete : canDelete) ||
      !window.confirm(t('customer.actions.delete'))
    )
      return;
    setSaving(true);
    try {
      if (isExpenses) await deleteExpense(Number(item.id));
      else await deleteBusinessModuleResource(route, item.id as string | number);
      setRefresh((value) => value + 1);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  }

  const financeKind =
    source?.path === 'cashbox/receivables'
      ? 'receivable'
      : requestLiabilityType === 'expense_liability' ||
          requestLiabilityType === 'supplier_liability'
        ? requestLiabilityType
        : undefined;
  const financeAction: LiveTableActions['payment'] =
    financeKind && currentItems.some((item) => canOpenFinancePayment(financeKind, item))
      ? { kind: financeKind, onSaved: () => setRefresh((value) => value + 1) }
      : undefined;

  const tableColumns = buildTableColumns(
    columnKeys,
    financeAction ||
      (fields && (canUpdate || canDelete)) ||
      (isExpenses && currentItems.some((row) => row.can_view || row.can_edit || row.can_delete))
      ? {
          saving,
          title: t('customer.actions.title'),
          edit: t('management.action.edit'),
          remove: t('customer.actions.delete'),
          payment: financeAction,
          expense: isExpenses,
          view: t('customer.actions.view'),
          onView: isExpenses ? (item) => setExpenseDetailId(Number(item.id)) : undefined,
          onEdit: isExpenses
            ? (item) => setExpenseEditId(Number(item.id))
            : canUpdate
              ? openForm
              : undefined,
          onRemove: isExpenses || canDelete ? (item) => void remove(item) : undefined
        }
      : undefined,
    queryFields
  );
  const secondaryColumns = buildTableColumns(secondaryColumnKeys, undefined, ledgerFields);

  return (
    <PageContainer pageTitle={title} scrollMode='contained'>
      {expenseDetailId !== undefined && (
        <ExpenseDetailDialog id={expenseDetailId} onClose={() => setExpenseDetailId(undefined)} />
      )}
      {expenseEditId !== undefined && (
        <ExpenseEditDialog
          id={expenseEditId}
          onClose={() => setExpenseEditId(undefined)}
          onSaved={() => setRefresh((value) => value + 1)}
        />
      )}
      <Card className='min-h-0 flex-1'>
        <CardContent className='flex h-full flex-col gap-4 p-4'>
          {(canList || canCreate || canCreateExpense || canCreateCash) && (
            <div className='flex justify-end gap-2'>
              {canCreateExpense && (
                <ExpenseCreateDialog onCreated={() => setRefresh((value) => value + 1)} />
              )}
              {canCreateCash && (
                <CashOperationCreator onCreated={() => setRefresh((value) => value + 1)} />
              )}
              {fields && canCreate && (
                <Button onClick={() => openForm(null)}>{t('management.action.create')}</Button>
              )}
              {canFilterLiabilities && (
                <select
                  className='h-9 rounded-md border bg-background px-3'
                  aria-label={t('cashbox.liabilityType')}
                  value={requestLiabilityType}
                  onChange={(event) => {
                    void setPage(1);
                    void setSecondaryPage(1);
                    void setLiabilityType(event.target.value || null);
                  }}
                >
                  <option value=''>{t('cashbox.liability.total_payables')}</option>
                  {liabilityTypes
                    .filter(([, key]) => metrics.some((metric) => metric.label === key))
                    .map(([type, key]) => (
                      <option value={type} key={type}>
                        {t(`cashbox.liability.${key}`)}
                      </option>
                    ))}
                </select>
              )}
              {canList && (
                <Button
                  variant='outline'
                  disabled={loading}
                  onClick={() => setRefresh((value) => value + 1)}
                >
                  {t('management.action.refresh')}
                </Button>
              )}
            </div>
          )}
          {source?.filters?.length ? (
            <div
              className='grid gap-3 rounded-md border bg-muted/20 p-4 sm:grid-cols-2 lg:grid-cols-4'
              role='group'
              aria-label={t('reportSuite.filter.title')}
            >
              {source.filters.includes('from_date') ? (
                <label className='grid gap-1 text-sm'>
                  <span>{t('reportSuite.filter.from')}</span>
                  <Input
                    type='date'
                    value={fromDate}
                    max={toDate || undefined}
                    onChange={(event) => {
                      void setPage(1);
                      void setFromDate(event.target.value || null);
                    }}
                  />
                </label>
              ) : null}
              {source.filters.includes('to_date') ? (
                <label className='grid gap-1 text-sm'>
                  <span>{t('reportSuite.filter.to')}</span>
                  <Input
                    type='date'
                    value={toDate}
                    min={fromDate || undefined}
                    onChange={(event) => {
                      void setPage(1);
                      void setToDate(event.target.value || null);
                    }}
                  />
                </label>
              ) : null}
              {source.filters.includes('warehouse') ? (
                <label className='grid gap-1 text-sm'>
                  <span>{t('reportSuite.filter.warehouse')}</span>
                  <select
                    className='h-9 rounded-md border bg-background px-3'
                    value={warehouse}
                    onChange={(event) => {
                      void setPage(1);
                      void setWarehouse(event.target.value || null);
                    }}
                  >
                    <option value=''>{t('reportSuite.warehouse.all')}</option>
                    {currentOptions.map((option) => (
                      <option key={String(option.id)} value={String(option.id)}>
                        {display(option.name)}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <div className='flex items-end'>
                <Button
                  type='button'
                  variant='outline'
                  disabled={!fromDate && !toDate && !warehouse}
                  onClick={() => {
                    void setPage(1);
                    void Promise.all([setFromDate(null), setToDate(null), setWarehouse(null)]);
                  }}
                >
                  {t('common.clear')}
                </Button>
              </div>
            </div>
          ) : null}
          {showForm && fields && (editing ? canUpdate : canCreate) ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                formApi.handleSubmit();
              }}
              className='grid gap-3 rounded-md border p-4 sm:grid-cols-2 lg:grid-cols-4'
            >
              {fields.map((key) => (
                <label key={key} className='grid gap-1 text-sm'>
                  <span>{label(key)}</span>
                  {key === 'country_id' || key === 'state_id' ? (
                    <select
                      className='h-9 rounded-md border bg-background px-3'
                      required
                      value={form[key] ?? ''}
                      onChange={(event) => {
                        setForm((value) => ({ ...value, [key]: event.target.value }));
                        formApi.setFieldValue(key as keyof LiveResourceValues, event.target.value);
                      }}
                    >
                      <option value=''>—</option>
                      {currentOptions.map((option) => (
                        <option key={String(option.id)} value={String(option.id)}>
                          {display(option.name)}
                        </option>
                      ))}
                    </select>
                  ) : key === 'status' ? (
                    <select
                      className='h-9 rounded-md border bg-background px-3'
                      value={form[key] ?? 'active'}
                      onChange={(event) => {
                        setForm((value) => ({ ...value, [key]: event.target.value }));
                        formApi.setFieldValue(key as keyof LiveResourceValues, event.target.value);
                      }}
                    >
                      <option value='active'>{t('management.status.active')}</option>
                      <option value='inactive'>{t('management.status.inactive')}</option>
                    </select>
                  ) : (
                    <Input
                      required={key !== 'desc'}
                      value={form[key] ?? ''}
                      onChange={(event) => {
                        setForm((value) => ({ ...value, [key]: event.target.value }));
                        formApi.setFieldValue(key as keyof LiveResourceValues, event.target.value);
                      }}
                    />
                  )}
                </label>
              ))}
              <div className='flex items-end gap-2'>
                <Button type='submit' disabled={saving}>
                  {t('management.action.save')}
                </Button>
                <Button type='button' variant='outline' onClick={() => setShowForm(false)}>
                  {t('common.cancel')}
                </Button>
              </div>
            </form>
          ) : null}
          {(canList || !source) && currentError ? (
            <p role='alert' className='text-sm text-destructive'>
              {currentError}
            </p>
          ) : null}
          {loading ? <p className='text-sm text-muted-foreground'>{t('branch.loading')}</p> : null}
          {canList && !loading && currentMetrics.length > 0 ? (
            <dl className='grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
              {currentMetrics.map((metric) => {
                const liabilityKey =
                  metric.label === 'total_payables'
                    ? 'total_payables'
                    : liabilityTypes.find(([, key]) => key === metric.label)?.[1];
                return (
                  <div key={metric.label} className='rounded-lg border bg-muted/25 p-3'>
                    <dt className='text-xs font-medium text-muted-foreground'>
                      {source?.path === 'cashbox/payables' && liabilityKey
                        ? t(`cashbox.liability.${liabilityKey}`)
                        : label(metric.label)}
                    </dt>
                    <dd className='mt-1 text-lg font-semibold tabular-nums'>
                      {display(metric.value)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          ) : null}
          {!loading && canList ? (
            <div className='flex min-h-0 flex-[2] flex-col'>
              <DataListTable<PosRecord>
                ariaLabel={title}
                fillRows
                options={{
                  data: currentItems,
                  columns: tableColumns,
                  mode: 'server',
                  pageCount: pages,
                  shallow: true,
                  getRowId: (item, index) => String(item.id ?? index),
                  initialState: {
                    pagination: { pageIndex: 0, pageSize: 10 },
                    columnPinning: { start: [], end: ['actions'] }
                  }
                }}
              />
            </div>
          ) : null}
          {!loading && source?.secondaryColumns?.length ? (
            <section
              className='flex min-h-72 flex-1 flex-col gap-2'
              aria-label={secondaryTitle(source.path)}
            >
              <h2 className='text-sm font-semibold'>{secondaryTitle(source.path)}</h2>
              <DataListTable<PosRecord>
                ariaLabel={secondaryTitle(source.path)}
                options={{
                  data: currentSecondaryItems,
                  columns: secondaryColumns,
                  mode: 'server',
                  pageCount: secondaryPages,
                  shallow: true,
                  queryKeys: secondaryQueryKeys,
                  getRowId: (item, index) => String(item.id ?? item.customer_id ?? index),
                  initialState: { pagination: { pageIndex: 0, pageSize: 10 } }
                }}
              />
            </section>
          ) : null}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
