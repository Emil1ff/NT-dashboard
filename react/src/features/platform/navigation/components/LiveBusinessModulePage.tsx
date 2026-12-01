'use client';

import { useEffect, useState } from 'react';
import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent } from '@shared/components/ui/Card';
import { Input } from '@shared/components/ui/Input';
import { posRequest } from '@services/api/pos/posClient';
import { lastPage, record, rows, type PosRecord } from '@services/api/pos/posPayload';
import { posCollection } from '@services/api/pos/posCollection';
import { ExpenseCreator } from './ExpenseCreator';
import { CashOperationCreator } from './CashOperationCreator';
import { useAppForm } from '@shared/lib/form';
import { emptyLiveResource, liveResourceSchema, type LiveResourceValues } from '../schemas/liveResourceSchema';

interface ModuleSource { path: string; key?: string; nested?: string }

const sources: Record<string, ModuleSource> = {
  '/dashboard/accounting/cash-report': { path: 'cashbox/report/data', key: 'transactions' },
  '/dashboard/accounting/all-sales': { path: 'cashbox/all-sales' },
  '/dashboard/accounting/receivables': { path: 'cashbox/receivables', key: 'invoice_receivables', nested: 'data' },
  '/dashboard/accounting/payables': { path: 'cashbox/payables' },
  '/dashboard/accounting/add-expense': { path: 'expenses' },
  '/dashboard/accounting/order-sales': { path: 'ordered-sale-drafts' },
  '/dashboard/accounting/cash-transactions': { path: 'cash-operations' },
  '/dashboard/accounting/expense-categories': { path: 'expenses-categories' },
  '/dashboard/accounting/expenses': { path: 'expenses' },
  '/dashboard/settings/countries': { path: 'countries' },
  '/dashboard/settings/cities': { path: 'cities' },
  '/dashboard/settings/economic-zones': { path: 'states' },
  '/dashboard/reports/expired-products': { path: 'expired-products-report' },
  '/dashboard/settings/production-integration-logs': { path: 'production-dashboard/logs' }
};

const editableFields: Record<string, string[]> = {
  '/dashboard/settings/countries': ['name', 'shortname', 'phonecode'],
  '/dashboard/settings/economic-zones': ['name', 'country_id'],
  '/dashboard/settings/cities': ['name', 'state_id'],
  '/dashboard/accounting/expense-categories': ['name', 'desc', 'status']
};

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

export function LiveBusinessModulePage({ route, title }: { route: string; title: string }) {
  const { t } = useI18n();
  const source = sources[route];
  const [items, setItems] = useState<PosRecord[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [editing, setEditing] = useState<PosRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [options, setOptions] = useState<PosRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const fields = editableFields[route];
  const formApi = useAppForm({
    defaultValues: emptyLiveResource,
    validators: { onSubmit: liveResourceSchema },
    onSubmit: async ({ value }) => saveResource(value)
  });

  useEffect(() => {
    const dependency = route === '/dashboard/settings/cities' ? 'states'
      : route === '/dashboard/settings/economic-zones' ? 'countries' : null;
    if (!dependency) return;
    let active = true;
    posCollection(`api/v100/admin/${dependency}`).then((values) => { if (active) setOptions(values); })
      .catch(() => { if (active) setOptions([]); });
    return () => { active = false; };
  }, [route]);

  useEffect(() => {
    if (!source) return;
    let active = true;
    posRequest<unknown>(`api/v100/admin/${source.path}`, { query: { page, refresh }, preserveEnvelope: true })
      .then((payload) => {
        if (!active) return;
        const outer = record(payload);
        const body = typeof outer.status === 'boolean' || typeof outer.success === 'boolean'
          ? outer.data : payload;
        const parent = source.key ? record(body)[source.key] : body;
        const result = source.nested ? record(parent)[source.nested] : parent;
        setItems(rows(result));
        setPages(Math.max(1, lastPage(source.key ? parent : body)));
        setError('');
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : String(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [source, page, refresh]);

  const columns = Array.from(new Set(items.flatMap((item) => Object.keys(item))))
    .filter((key) => !['payload', 'metadata', 'meta'].includes(key));

  function openForm(item: PosRecord | null) {
    setEditing(item);
    const values = Object.fromEntries((fields ?? []).map((key) => [key, String(item?.[key === 'desc' ? 'description' : key] ?? (key === 'status' ? 'active' : ''))]));
    setForm(values);
    formApi.reset({ ...emptyLiveResource, ...values });
    setShowForm(true);
  }

  async function saveResource(value: LiveResourceValues) {
    if (!source || !fields) return;
    setSaving(true);
    try {
      await posRequest(`api/v100/admin/${source.path}${editing ? `/${editing.id}` : ''}`, {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(Object.fromEntries(fields.map((key) => [key, value[key as keyof LiveResourceValues]])))
      });
      setShowForm(false);
      setRefresh((value) => value + 1);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally { setSaving(false); }
  }

  async function remove(item: PosRecord) {
    if (!source || !window.confirm(t('customer.actions.delete'))) return;
    setSaving(true);
    try {
      await posRequest(`api/v100/admin/${source.path}/${item.id}`, { method: 'DELETE' });
      setRefresh((value) => value + 1);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally { setSaving(false); }
  }

  return (
    <PageContainer pageTitle={title} scrollMode='contained'>
      <Card className='min-h-0 flex-1'>
        <CardContent className='flex h-full flex-col gap-4 p-4'>
          <div className='flex justify-end gap-2'>
            {fields ? <Button onClick={() => openForm(null)}>{t('management.action.create')}</Button> : null}
            <Button variant='outline' onClick={() => { setLoading(true); setRefresh((value) => value + 1); }}>
              {t('management.action.refresh')}
            </Button>
          </div>
          {showForm && fields ? (
            <form onSubmit={(event) => { event.preventDefault(); event.stopPropagation(); formApi.handleSubmit(); }} className='grid gap-3 rounded-md border p-4 sm:grid-cols-2 lg:grid-cols-4'>
              {fields.map((key) => (
                <label key={key} className='grid gap-1 text-sm'>
                  <span>{label(key)}</span>
                  {key === 'country_id' || key === 'state_id' ? (
                    <select className='h-9 rounded-md border bg-background px-3' required value={form[key] ?? ''}
                      onChange={(event) => { setForm((value) => ({ ...value, [key]: event.target.value })); formApi.setFieldValue(key as keyof LiveResourceValues, event.target.value); }}>
                      <option value=''>—</option>
                      {options.map((option) => <option key={String(option.id)} value={String(option.id)}>{display(option.name)}</option>)}
                    </select>
                  ) : key === 'status' ? (
                    <select className='h-9 rounded-md border bg-background px-3' value={form[key] ?? 'active'}
                      onChange={(event) => { setForm((value) => ({ ...value, [key]: event.target.value })); formApi.setFieldValue(key as keyof LiveResourceValues, event.target.value); }}>
                      <option value='active'>{t('management.status.active')}</option><option value='inactive'>{t('management.status.inactive')}</option>
                    </select>
                  ) : <Input required={key !== 'desc'} value={form[key] ?? ''}
                    onChange={(event) => { setForm((value) => ({ ...value, [key]: event.target.value })); formApi.setFieldValue(key as keyof LiveResourceValues, event.target.value); }} />}
                </label>
              ))}
              <div className='flex items-end gap-2'>
                <Button type='submit' disabled={saving}>{t('management.action.save')}</Button>
                <Button type='button' variant='outline' onClick={() => setShowForm(false)}>{t('common.cancel')}</Button>
              </div>
            </form>
          ) : null}
          {route === '/dashboard/accounting/add-expense' ? <ExpenseCreator onCreated={() => setRefresh((value) => value + 1)} /> : null}
          {route === '/dashboard/accounting/cash-transactions' ? <CashOperationCreator onCreated={() => setRefresh((value) => value + 1)} /> : null}
          {error ? <p role='alert' className='text-sm text-destructive'>{error}</p> : null}
          {loading ? <p className='text-sm text-muted-foreground'>{t('branch.loading')}</p> : null}
          {!loading && !error && items.length === 0 ? <p className='text-sm text-muted-foreground'>{t('table.empty.noData.title')}</p> : null}
          {items.length > 0 ? (
            <div className='min-h-0 flex-1 overflow-auto rounded-md border'>
              <table className='w-full min-w-max text-sm'>
                <thead className='sticky top-0 bg-muted/90 text-left'>
                  <tr>{columns.map((key) => <th key={key} className='px-3 py-2 font-medium'>{label(key)}</th>)}{fields ? <th className='px-3 py-2' aria-label={t('customer.actions.title')} /> : null}</tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr key={String(item.id ?? index)} className='border-t'>
                      {columns.map((key) => <td key={key} className='max-w-80 truncate px-3 py-2'>{display(item[key])}</td>)}
                      {fields ? <td className='flex gap-2 px-3 py-2'>
                        <Button size='sm' variant='outline' disabled={saving} onClick={() => openForm(item)}>{t('management.action.edit')}</Button>
                        <Button size='sm' variant='outline' disabled={saving} onClick={() => void remove(item)}>{t('customer.actions.delete')}</Button>
                      </td> : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {pages > 1 ? (
            <div className='flex items-center justify-end gap-3'>
              <Button variant='outline' disabled={page <= 1} onClick={() => { setLoading(true); setPage((value) => value - 1); }}>‹</Button>
              <span className='text-sm tabular-nums'>{page} / {pages}</span>
              <Button variant='outline' disabled={page >= pages} onClick={() => { setLoading(true); setPage((value) => value + 1); }}>›</Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
