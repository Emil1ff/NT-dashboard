'use client';

import { useId, useState, type ReactNode } from 'react';
import { useStore } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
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
import { Input } from '@shared/components/ui/Input';
import { Textarea } from '@shared/components/ui/Textarea';
import { useAppForm } from '@shared/lib/form';
import type {
  DocumentChoice,
  DocumentEditorData,
  DocumentEditorPatch,
  DocumentFieldValue,
  DocumentFieldValues,
  DocumentProductChoice
} from '@services/api/core/documentEditorTypes';

type Props = {
  type: 'purchase' | 'invoice';
  id: number;
  title: string;
  description: string;
  label: (field: string) => string;
  load: (signal: AbortSignal) => Promise<DocumentEditorData>;
  save: (patch: DocumentEditorPatch) => Promise<unknown>;
  lookup?: (key: string, search: string, signal: AbortSignal) => Promise<DocumentChoice[]>;
  lookupProducts?: (
    search: string,
    page: number,
    descending: boolean,
    signal: AbortSignal
  ) => Promise<{ products: DocumentProductChoice[]; has_more: boolean }>;
  onClose: () => void;
  onSaved: () => void;
};

export function documentEditorFieldLabel(
  t: (key: TranslationKey, values?: Record<string, string | number>) => string,
  key: string
) {
  if (key.startsWith('billing_') || key.startsWith('shipping_')) {
    const section = key.startsWith('billing_') ? 'billing' : 'shipping';
    return t(`documentEditor.${section}`, {
      field: t(`documentEditor.field.${key.slice(section.length + 1)}` as TranslationKey)
    });
  }
  return t(`documentEditor.field.${key}` as TranslationKey);
}

export function DocumentEditorDialog(props: Props) {
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const [saving, setSaving] = useState(false);
  const { title, description, onClose, type, id, load } = props;
  const query = useQuery({
    queryKey: ['document-editor', selectedBranch.id, type, id],
    queryFn: ({ signal }) => load(signal),
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: false
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!saving}
        className='max-h-[90dvh] gap-0 overflow-hidden p-0 sm:max-w-4xl'
      >
        <DialogHeader className='border-b px-5 py-4'>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {query.isFetching ? (
          <p className='p-5' role='status'>
            {t('common.loading')}
          </p>
        ) : query.error ? (
          <div className='space-y-3 p-5'>
            <p className='text-destructive' role='alert'>
              {query.error.message}
            </p>
            <Button variant='outline' onClick={() => void query.refetch()}>
              {t('common.tryAgain')}
            </Button>
          </div>
        ) : (
          query.data && (
            <EditorForm
              key={query.data.version}
              {...props}
              data={query.data}
              saving={saving}
              setSaving={setSaving}
            />
          )
        )}
      </DialogContent>
    </Dialog>
  );
}

const schema = z.object({
  fields: z.record(z.string(), z.string()),
  rows: z.array(
    z.object({ id: z.number(), fields: z.record(z.string(), z.string()), remove: z.boolean() })
  ),
  added: z.array(
    z.object({ key: z.string(), title: z.string(), fields: z.record(z.string(), z.string()) })
  )
});

const numericKeys = new Set([
  'quantity',
  'price',
  'sale_price',
  'discount',
  'expiry_alert_days',
  'country',
  'state',
  'city',
  'supplier',
  'warehouse',
  'customer_id'
]);
const requiredKeys = new Set(['quantity', 'price', 'date', 'supplier', 'warehouse', 'discount']);
const dateKeys = new Set(['date', 'due_date', 'expiry_date']);
const textareaKeys = new Set(['note', 'notes', 'product_note', 'short_address']);
const lookupFields = new Set(['supplier', 'country', 'state', 'city', 'customer_id']);

function asFormFields(fields: DocumentFieldValues) {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, value == null ? '' : String(value)])
  );
}

function changedFields(original: DocumentFieldValues, current: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(current).flatMap(([key, value]) => {
      if (String(original[key] ?? '') === value) return [];
      const converted: DocumentFieldValue =
        value === ''
          ? null
          : key === 'include_vat'
            ? value === 'true'
            : numericKeys.has(key)
              ? Number(value)
              : value;
      return [[key, converted]];
    })
  );
}

function EditorForm({
  data,
  label,
  lookup,
  lookupProducts,
  save,
  onSaved,
  onClose,
  saving,
  setSaving
}: Props & {
  data: DocumentEditorData;
  saving: boolean;
  setSaving: (value: boolean) => void;
}) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const initial: z.infer<typeof schema> = {
    fields: asFormFields(data.fields),
    rows: data.rows.map((row) => ({ id: row.id, fields: asFormFields(row.fields), remove: false })),
    added: []
  };
  const form = useAppForm({
    defaultValues: initial,
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      const fields = changedFields(data.fields, value.fields);
      const rows = value.rows.flatMap<DocumentEditorPatch['rows'][number]>((row, index) => {
        const patch = changedFields(data.rows[index].fields, row.fields);
        if (row.remove) return [{ id: row.id, remove: true }];
        return Object.keys(patch).length ? [{ id: row.id, fields: patch }] : [];
      });
      const added = value.added.map((line) => ({
        key: line.key,
        fields: changedFields({}, line.fields)
      }));
      if (saving || (!Object.keys(fields).length && !rows.length && !added.length)) return;
      setSaving(true);
      setError('');
      try {
        await save({ version: data.version, fields, rows, added });
        toast.success(t('documentEditor.saved'));
        onSaved();
        onClose();
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : t('common.error'));
      } finally {
        setSaving(false);
      }
    }
  });
  const values = useStore(form.store, (state) => state.values);
  const fieldCount =
    Object.keys(data.fields).length +
    data.rows.reduce(
      (sum, row) => sum + Object.keys(row.fields).length + Number(Boolean(row.can_remove)),
      0
    );
  return (
    <form
      className='min-h-0'
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <fieldset disabled={saving} className='max-h-[64dvh] space-y-4 overflow-auto px-5 py-4'>
        {!fieldCount && !data.can_add && <p className='text-sm'>{t('documentEditor.noFields')}</p>}
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
          {Object.keys(data.fields).map((key) => (
            <EditorField
              key={key}
              name={key}
              label={label(key)}
              value={values.fields[key]}
              choices={data.choices[key]}
              lookup={
                lookup && lookupFields.has(key)
                  ? (search, signal) => lookup(key, search, signal)
                  : undefined
              }
              onChange={(value) => form.setFieldValue('fields', { ...values.fields, [key]: value })}
            />
          ))}
        </div>
        {data.rows
          .filter((row) => Object.keys(row.fields).length || row.can_remove)
          .map((row) => {
            const draft = values.rows.find((item) => item.id === row.id);
            if (!draft) return null;
            return (
              <section key={row.id} className='space-y-3 rounded-lg border p-3'>
                <div className='flex items-center justify-between gap-2'>
                  <h3 className='text-sm font-semibold'>
                    {row.title || t('documentEditor.item', { id: row.id })}
                  </h3>
                  {row.can_remove &&
                    (draft.remove ||
                      values.added.length > 0 ||
                      values.rows.some((item) => item.id !== row.id && !item.remove)) && (
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        onClick={() =>
                          form.setFieldValue(
                            'rows',
                            values.rows.map((item) =>
                              item.id === row.id ? { ...item, remove: !item.remove } : item
                            )
                          )
                        }
                      >
                        {t(draft.remove ? 'documentEditor.restore' : 'documentEditor.remove')}
                      </Button>
                    )}
                </div>
                {!draft.remove && (
                  <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
                    {Object.keys(row.fields).map((key) => (
                      <EditorField
                        key={key}
                        name={key}
                        label={label(key)}
                        value={draft.fields[key]}
                        minimum={key === 'quantity' ? row.minimum : undefined}
                        onChange={(next) =>
                          form.setFieldValue(
                            'rows',
                            values.rows.map((item) =>
                              item.id === row.id
                                ? { ...item, fields: { ...item.fields, [key]: next } }
                                : item
                            )
                          )
                        }
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        {data.can_add && lookupProducts && (
          <ProductPicker
            lookup={lookupProducts}
            onAdd={(product) => {
              if (!values.added.some((line) => line.key === product.key)) {
                form.setFieldValue('added', [
                  ...values.added,
                  { key: product.key, title: product.title, fields: asFormFields(product.fields) }
                ]);
              }
            }}
          />
        )}
        {values.added.map((row) => (
          <section key={row.key} className='space-y-3 rounded-lg border p-3'>
            <div className='flex items-center justify-between gap-2'>
              <h3 className='text-sm font-semibold'>{row.title}</h3>
              <Button
                type='button'
                size='sm'
                variant='outline'
                onClick={() =>
                  form.setFieldValue(
                    'added',
                    values.added.filter((item) => item.key !== row.key)
                  )
                }
              >
                {t('documentEditor.remove')}
              </Button>
            </div>
            <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
              {Object.entries(row.fields).map(([key, value]) => (
                <EditorField
                  key={key}
                  name={key}
                  label={label(key)}
                  value={value}
                  onChange={(next) =>
                    form.setFieldValue(
                      'added',
                      values.added.map((item) =>
                        item.key === row.key
                          ? { ...item, fields: { ...item.fields, [key]: next } }
                          : item
                      )
                    )
                  }
                />
              ))}
            </div>
          </section>
        ))}
        {error && (
          <p role='alert' className='text-destructive'>
            {error}
          </p>
        )}
      </fieldset>
      <DialogFooter className='m-0 rounded-none border-t bg-background px-5 py-3'>
        <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type='submit' disabled={saving || (!fieldCount && !values.added.length)}>
          {t(saving ? 'common.loading' : 'management.action.save')}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ProductPicker({
  lookup,
  onAdd
}: {
  lookup: NonNullable<Props['lookupProducts']>;
  onAdd: (product: DocumentProductChoice) => void;
}) {
  const { t } = useI18n();
  const id = useId();
  const [search, setSearch] = useState('');
  const [requested, setRequested] = useState<string>();
  const [page, setPage] = useState(1);
  const [descending, setDescending] = useState(false);
  const [choice, setChoice] = useState('');
  const query = useQuery({
    queryKey: ['document-editor-products', id, requested, page, descending],
    enabled: requested !== undefined,
    queryFn: ({ signal }) => lookup(requested ?? '', page, descending, signal),
    retry: false
  });
  function find() {
    setChoice('');
    if (requested === search.trim() && page === 1) void query.refetch();
    else {
      setPage(1);
      setRequested(search.trim());
    }
  }
  const product = query.data?.products.find((item) => item.key === choice);
  return (
    <div className='space-y-2 rounded-lg border p-3'>
      <div className='flex flex-wrap gap-2'>
        <Input
          className='min-w-32 flex-1'
          value={search}
          maxLength={100}
          aria-label={t('purchase.form.productSearch')}
          placeholder={t('purchase.form.productSearch')}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              find();
            }
          }}
        />
        <Button type='button' variant='outline' disabled={query.isFetching} onClick={find}>
          {t('documentEditor.search')}
        </Button>
      </div>
      {requested !== undefined && (
        <div className='flex flex-wrap items-center gap-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={query.isFetching}
            onClick={() => {
              setChoice('');
              setPage(1);
              setDescending(!descending);
            }}
          >
            {t(descending ? 'table.desc' : 'table.asc')}
          </Button>
          {(page > 1 || query.data?.has_more) && (
            <>
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={query.isFetching || page <= 1}
                onClick={() => {
                  setChoice('');
                  setPage(page - 1);
                }}
              >
                {t('table.previousPage')}
              </Button>
              <span className='text-sm tabular-nums'>{page}</span>
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={query.isFetching || !query.data?.has_more}
                onClick={() => {
                  setChoice('');
                  setPage(page + 1);
                }}
              >
                {t('table.nextPage')}
              </Button>
            </>
          )}
        </div>
      )}
      {query.error && (
        <p role='alert' className='text-sm text-destructive'>
          {query.error.message}
        </p>
      )}
      {query.data?.products.length === 0 && (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('common.noResults')}
        </p>
      )}
      {Boolean(query.data?.products.length) && (
        <div className='flex flex-wrap gap-2'>
          <select
            aria-label={t('purchase.field.product')}
            className='h-9 min-w-32 flex-1 rounded-md border bg-background px-2 text-sm'
            value={choice}
            onChange={(event) => setChoice(event.target.value)}
          >
            <option value=''>{t('customer.placeholder.select')}</option>
            {query.data?.products.map((item) => (
              <option key={item.key} value={item.key}>
                {item.title}
                {item.code ? ' · ' + item.code : ''}
              </option>
            ))}
          </select>
          <Button
            type='button'
            variant='outline'
            onClick={() => {
              if (product) {
                onAdd(product);
                setChoice('');
              }
            }}
            disabled={!product}
          >
            {t('purchase.form.addProduct')}
          </Button>
        </div>
      )}
    </div>
  );
}

function EditorField({
  name,
  label,
  value,
  onChange,
  choices,
  lookup,
  minimum
}: {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  choices?: DocumentChoice[];
  lookup?: (search: string, signal: AbortSignal) => Promise<DocumentChoice[]>;
  minimum?: number;
}) {
  const { t } = useI18n();
  const id = useId();
  const [search, setSearch] = useState('');
  const [requested, setRequested] = useState<string>();
  const [selected, setSelected] = useState<DocumentChoice>();
  const query = useQuery({
    queryKey: ['document-editor-lookup', id, requested],
    enabled: Boolean(lookup && requested !== undefined),
    queryFn: ({ signal }) => lookup?.(requested ?? '', signal) ?? Promise.resolve([]),
    retry: false
  });
  const defaults =
    name === 'discount_type'
      ? [
          { value: 'fixed', label: t('documentEditor.fixed') },
          { value: 'percent', label: t('documentEditor.percent') }
        ]
      : name === 'include_vat'
        ? [
            { value: 'true', label: t('documentEditor.yes') },
            { value: 'false', label: t('documentEditor.no') }
          ]
        : [];
  const options = [
    ...new Map(
      [...defaults, ...(choices ?? []), ...(query.data ?? []), ...(selected ? [selected] : [])].map(
        (choice) => [String(choice.value), choice]
      )
    ).values()
  ];
  let input: ReactNode;
  if (lookup || choices || defaults.length) {
    input = (
      <>
        {lookup && (
          <div className='flex gap-2'>
            <Input
              aria-label={t('documentEditor.lookup', { field: label })}
              value={search}
              maxLength={120}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  setRequested(search.trim());
                }
              }}
            />
            <Button
              type='button'
              variant='outline'
              disabled={query.isFetching}
              onClick={() => {
                if (requested === search.trim()) void query.refetch();
                else setRequested(search.trim());
              }}
            >
              {t('documentEditor.search')}
            </Button>
          </div>
        )}
        <select
          id={id}
          className='h-9 w-full rounded-md border bg-background px-2 text-sm'
          required={requiredKeys.has(name)}
          value={value}
          onChange={(event) => {
            setSelected(options.find((option) => String(option.value) === event.target.value));
            onChange(event.target.value);
          }}
        >
          <option value=''>{t('customer.placeholder.select')}</option>
          {options.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
        {query.error && (
          <span role='alert' className='text-xs text-destructive'>
            {query.error.message}
          </span>
        )}
        {query.data?.length === 0 && (
          <span role='status' className='text-xs text-muted-foreground'>
            {t('common.noResults')}
          </span>
        )}
      </>
    );
  } else if (textareaKeys.has(name)) {
    input = (
      <Textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} rows={2} />
    );
  } else {
    const type = dateKeys.has(name) ? 'date' : numericKeys.has(name) ? 'number' : 'text';
    input = (
      <Input
        id={id}
        value={value}
        type={type}
        required={requiredKeys.has(name) && Boolean(value)}
        min={
          name === 'quantity' ? Math.max(minimum ?? 0, 0.0001) : type === 'number' ? 0 : undefined
        }
        step={
          name === 'quantity' || name === 'price' || name === 'sale_price' || name === 'discount'
            ? 0.0001
            : undefined
        }
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }
  return (
    <div className='space-y-1.5'>
      <label htmlFor={id} className='block text-sm font-medium'>
        {label}
      </label>
      {input}
    </div>
  );
}
