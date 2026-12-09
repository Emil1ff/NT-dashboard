'use client';

import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@shared/components/ui/Table';
import type {
  ProductionFields,
  ProductionHistory,
  ProductionHistoryRow
} from '@services/api/production/productionTypes';
import { ProductionStatusBadge } from './ProductionStatusBadge';

type Translate = ReturnType<typeof useI18n>['t'];

export function productionFieldLabel(key: string, t: Translate) {
  return key === 'id' ? 'ID' : t(`production.field.${key}` as TranslationKey);
}

export function useProductionInspection<T>(
  key: readonly (string | number)[],
  load: (signal: AbortSignal) => Promise<T>,
  enabled = true
) {
  const { access } = useAccess();
  const { locale } = useI18n();
  return useQuery({
    queryKey: [
      'production-inspection',
      access.branch_id,
      Object.keys(access.permissions).toSorted(),
      locale,
      ...key
    ],
    queryFn: ({ signal }) => load(signal),
    retry: false,
    enabled
  });
}

export function ProductionValue({
  field,
  value
}: {
  field: string;
  value: ProductionFields[string];
}) {
  const { locale } = useI18n();
  if (value == null || value === '') return <span className='text-muted-foreground'>—</span>;
  if (['status', 'statusFrom', 'statusTo', 'labelStatus', 'recreateStatus'].includes(field)) {
    return <ProductionStatusBadge status={String(value)} />;
  }
  if (field.endsWith('At') || field.endsWith('Maintenance')) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return (
        <time dateTime={date.toISOString()}>
          {new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
            date
          )}
        </time>
      );
    }
  }
  return typeof value === 'number'
    ? new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(value)
    : value;
}

export function ProductionInspectionDialog({
  title,
  description,
  onClose,
  fields,
  pending,
  error,
  retry,
  children,
  actions
}: {
  title: string;
  description: string;
  onClose: () => void;
  fields?: ProductionFields;
  pending?: boolean;
  error?: string;
  retry?: () => void;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-4xl'>
        <DialogHeader className='border-b px-5 py-4 pr-12'>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className='min-h-0 space-y-5 overflow-auto px-5 py-4'>
          {pending ? (
            <p role='status' className='text-sm text-muted-foreground'>
              {t('common.loading')}
            </p>
          ) : error ? (
            <div role='alert' className='space-y-2 text-sm text-destructive'>
              <p>{error}</p>
              {retry && (
                <Button type='button' variant='outline' size='sm' onClick={retry}>
                  {t('common.tryAgain')}
                </Button>
              )}
            </div>
          ) : (
            <>
              {fields && Object.keys(fields).length > 0 && (
                <dl className='grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3'>
                  {Object.entries(fields).map(([field, value]) => (
                    <div key={field} className='min-w-0 rounded-lg border bg-muted/15 p-3'>
                      <dt className='text-xs font-medium text-muted-foreground'>
                        {productionFieldLabel(field, t)}
                      </dt>
                      <dd className='mt-1 whitespace-pre-wrap break-words text-sm font-medium'>
                        <ProductionValue field={field} value={value} />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {children}
            </>
          )}
        </div>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-5 py-3'>
          <Button variant='outline' onClick={onClose}>
            {t('common.close')}
          </Button>
          {!pending && !error && actions}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ProductionHistoryPane({
  title,
  keyParts,
  load,
  renderAction
}: {
  title: string;
  keyParts: readonly (string | number)[];
  load: (page: number, signal: AbortSignal) => Promise<ProductionHistory>;
  renderAction?: (row: ProductionHistoryRow, refresh: () => void) => ReactNode;
}) {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const history = useProductionInspection([...keyParts, page], (signal) => load(page, signal));
  const data = history.data;

  return (
    <section aria-label={title} className='space-y-2'>
      <h3 className='text-sm font-semibold'>{title}</h3>
      {history.isPending ? (
        <p role='status' className='p-2 text-sm text-muted-foreground'>
          {t('common.loading')}
        </p>
      ) : history.isError ? (
        <div className='space-y-2'>
          <p role='alert' className='text-sm text-destructive'>
            {history.error.message}
          </p>
          <Button type='button' variant='outline' size='sm' onClick={() => void history.refetch()}>
            {t('common.tryAgain')}
          </Button>
        </div>
      ) : data?.items.length ? (
        <>
          <div className='overflow-auto rounded-lg border'>
            <Table aria-label={title}>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  {data.columns.map((field) => (
                    <TableHead key={field}>{productionFieldLabel(field, t)}</TableHead>
                  ))}
                  {renderAction && <TableHead>{t('customer.actions.title')}</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.id}</TableCell>
                    {data.columns.map((field) => (
                      <TableCell key={field}>
                        <ProductionValue field={field} value={row[field]} />
                      </TableCell>
                    ))}
                    {renderAction && (
                      <TableCell>{renderAction(row, () => void history.refetch())}</TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {data.last_page > 1 && (
            <div className='flex items-center justify-end gap-2'>
              <Button
                type='button'
                size='icon-sm'
                variant='outline'
                aria-label={t('common.previous')}
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <Icons.chevronLeft />
              </Button>
              <span className='text-xs tabular-nums text-muted-foreground'>
                {page} / {data.last_page}
              </span>
              <Button
                type='button'
                size='icon-sm'
                variant='outline'
                aria-label={t('common.next')}
                disabled={page >= data.last_page}
                onClick={() => setPage(page + 1)}
              >
                <Icons.chevronRight />
              </Button>
            </div>
          )}
        </>
      ) : (
        <p className='rounded-lg border p-3 text-sm text-muted-foreground'>
          {t('table.empty.noData.title')}
        </p>
      )}
    </section>
  );
}

export function ProductionRequestButton({
  label,
  request,
  onSuccess
}: {
  label: string;
  request: () => Promise<{ sync_status: string }>;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const result = await request();
      if (result.sync_status === 'outbound_failed') toast.error(t('production.action.syncFailed'));
      else toast.success(t('production.action.saved'));
      onSuccess();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button type='button' variant='outline' size='sm' disabled={busy} onClick={() => void submit()}>
      {busy ? t('common.loading') : label}
    </Button>
  );
}
