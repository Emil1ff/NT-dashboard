'use client';

import { useEffect, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs';
import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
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
import { ExpenseCreator } from './ExpenseCreator';
import { CashOperationCreator } from './CashOperationCreator';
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

const hiddenColumnKeys = new Set(['payload', 'metadata', 'meta', 'action', 'reload']);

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
  onEdit: (item: PosRecord) => void;
  onRemove: (item: PosRecord) => void;
}

function buildTableColumns(keys: string[], actions?: LiveTableActions) {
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
    meta: { label: label(key) }
  }));

  if (actions) {
    columns.push({
      id: 'actions',
      header: actions.title,
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <div className='flex justify-end gap-2'>
          <Button
            size='sm'
            variant='outline'
            disabled={actions.saving}
            onClick={() => actions.onEdit(row.original)}
          >
            {actions.edit}
          </Button>
          <Button
            size='sm'
            variant='outline'
            disabled={actions.saving}
            onClick={() => actions.onRemove(row.original)}
          >
            {actions.remove}
          </Button>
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
  const source = getBusinessModuleSource(route);
  const [items, setItems] = useState<PosRecord[]>([]);
  const [metrics, setMetrics] = useState<BusinessModuleMetric[]>([]);
  const [secondaryItems, setSecondaryItems] = useState<PosRecord[]>([]);
  const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [perPage] = useQueryState('perPage', parseAsInteger.withDefault(10));
  const [secondaryPage] = useQueryState('secondaryPage', parseAsInteger.withDefault(1));
  const [secondaryPerPage] = useQueryState('secondaryPerPage', parseAsInteger.withDefault(10));
  const [fromDate, setFromDate] = useQueryState('from_date', parseAsString.withDefault(''));
  const [toDate, setToDate] = useQueryState('to_date', parseAsString.withDefault(''));
  const [warehouse, setWarehouse] = useQueryState('warehouse', parseAsString.withDefault(''));
  const [pages, setPages] = useState(1);
  const [secondaryPages, setSecondaryPages] = useState(1);
  const [error, setError] = useState('');
  const [responseKey, setResponseKey] = useState('');
  const [refresh, setRefresh] = useState(0);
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
  const requestKey = JSON.stringify({
    route,
    page,
    perPage,
    secondaryPage,
    secondaryPerPage,
    refresh,
    requestFromDate,
    requestToDate,
    requestWarehouse
  });
  const responseIsCurrent = responseKey === requestKey;
  const loading = Boolean(source) && !responseIsCurrent;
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
    if (!source?.dependency) return;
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
  }, [route, source?.dependency]);

  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    loadBusinessModule(
      route,
      {
        page,
        perPage,
        secondaryPage,
        secondaryPerPage,
        filters: {
          from_date: requestFromDate || undefined,
          to_date: requestToDate || undefined,
          warehouse: requestWarehouse || undefined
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
    source,
    page,
    perPage,
    secondaryPage,
    secondaryPerPage,
    requestFromDate,
    requestToDate,
    requestWarehouse,
    requestKey
  ]);

  const columnKeys = tableColumnKeys(source?.columns ?? [], currentItems);
  const secondaryColumnKeys = tableColumnKeys(
    source?.secondaryColumns ?? [],
    currentSecondaryItems
  );

  function openForm(item: PosRecord | null) {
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
    if (!source || !fields) return;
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
    if (!source || !window.confirm(t('customer.actions.delete'))) return;
    setSaving(true);
    try {
      await deleteBusinessModuleResource(route, item.id as string | number);
      setRefresh((value) => value + 1);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  }

  const tableColumns = buildTableColumns(
    columnKeys,
    fields
      ? {
          saving,
          title: t('customer.actions.title'),
          edit: t('management.action.edit'),
          remove: t('customer.actions.delete'),
          onEdit: openForm,
          onRemove: (item) => void remove(item)
        }
      : undefined
  );
  const secondaryColumns = buildTableColumns(secondaryColumnKeys);

  return (
    <PageContainer pageTitle={title} scrollMode='contained'>
      <Card className='min-h-0 flex-1'>
        <CardContent className='flex h-full flex-col gap-4 p-4'>
          <div className='flex justify-end gap-2'>
            {fields ? (
              <Button onClick={() => openForm(null)}>{t('management.action.create')}</Button>
            ) : null}
            <Button
              variant='outline'
              disabled={!source || loading}
              onClick={() => {
                setRefresh((value) => value + 1);
              }}
            >
              {t('management.action.refresh')}
            </Button>
          </div>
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
          {showForm && fields ? (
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
          {route === '/dashboard/accounting/add-expense' ? (
            <ExpenseCreator onCreated={() => setRefresh((value) => value + 1)} />
          ) : null}
          {route === '/dashboard/accounting/cash-transactions' ? (
            <CashOperationCreator onCreated={() => setRefresh((value) => value + 1)} />
          ) : null}
          {currentError ? (
            <p role='alert' className='text-sm text-destructive'>
              {currentError}
            </p>
          ) : null}
          {loading ? <p className='text-sm text-muted-foreground'>{t('branch.loading')}</p> : null}
          {!loading && currentMetrics.length > 0 ? (
            <dl className='grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
              {currentMetrics.map((metric) => (
                <div key={metric.label} className='rounded-lg border bg-muted/25 p-3'>
                  <dt className='text-xs font-medium text-muted-foreground'>
                    {label(metric.label)}
                  </dt>
                  <dd className='mt-1 text-lg font-semibold tabular-nums'>
                    {display(metric.value)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          {!loading && source ? (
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
                  initialState: { pagination: { pageIndex: 0, pageSize: 10 } }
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
                options={
                  source.path === 'cashbox/payables'
                    ? {
                        data: currentSecondaryItems,
                        columns: secondaryColumns,
                        mode: 'server',
                        pageCount: secondaryPages,
                        shallow: true,
                        queryKeys: {
                          page: 'secondaryPage',
                          perPage: 'secondaryPerPage',
                          sort: 'secondarySort',
                          joinOperator: 'secondaryJoinOperator'
                        },
                        getRowId: (item, index) => String(item.id ?? item.customer_id ?? index),
                        initialState: {
                          pagination: { pageIndex: 0, pageSize: secondaryPerPage }
                        }
                      }
                    : {
                        data: currentSecondaryItems,
                        columns: secondaryColumns,
                        mode: 'client',
                        shallow: true,
                        queryKeys: {
                          page: 'secondaryPage',
                          perPage: 'secondaryPerPage',
                          sort: 'secondarySort',
                          joinOperator: 'secondaryJoinOperator'
                        },
                        getRowId: (item, index) => String(item.id ?? item.customer_id ?? index),
                        initialState: {
                          pagination: { pageIndex: 0, pageSize: secondaryPerPage }
                        }
                      }
                }
              />
            </section>
          ) : null}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
