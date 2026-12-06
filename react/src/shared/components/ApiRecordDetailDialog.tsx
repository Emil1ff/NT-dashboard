'use client';

import type { ReactNode } from 'react';

import { useI18n } from '@core/i18n/I18nProvider';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';

interface ApiRecordDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  record: unknown;
  loading?: boolean;
  error?: string;
  actions?: ReactNode;
}

function label(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

function itemTitle(value: Record<string, unknown>, index: number): string {
  const preferredKeys = ['name', 'title', 'label', 'code', 'number', 'id'];
  const preferred = preferredKeys.map((key) => value[key]).find((entry) => !isEmpty(entry));
  return preferred === undefined ? `${index + 1}` : String(preferred);
}

function DetailRecord({ value, depth }: { value: Record<string, unknown>; depth: number }) {
  const entries = Object.entries(value);
  if (entries.length === 0) return <span className='text-muted-foreground'>—</span>;

  return (
    <dl className='divide-y rounded-lg border bg-background/60'>
      {entries.map(([key, entry]) => (
        <div
          key={key}
          className='grid gap-1 px-3 py-2.5 sm:grid-cols-[minmax(8rem,0.35fr)_1fr] sm:gap-4'
        >
          <dt className='break-words text-xs font-medium text-muted-foreground'>{label(key)}</dt>
          <dd className='min-w-0 break-words text-sm'>
            <DetailValue value={entry} depth={depth + 1} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DetailValue({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (isEmpty(value)) return <span className='text-muted-foreground'>—</span>;

  if (typeof value === 'boolean') {
    return <Badge variant={value ? 'default' : 'secondary'}>{value ? 'Bəli' : 'Xeyr'}</Badge>;
  }

  if (typeof value !== 'object') return <span>{String(value)}</span>;

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className='text-muted-foreground'>—</span>;

    const onlySimpleValues = value.every((entry) => entry === null || typeof entry !== 'object');
    if (onlySimpleValues) {
      return (
        <div className='flex flex-wrap gap-1.5'>
          {value.map((entry, index) => (
            <Badge
              key={`${String(entry)}-${index}`}
              variant='secondary'
              className='h-auto max-w-full whitespace-normal py-1'
            >
              {isEmpty(entry) ? '—' : String(entry)}
            </Badge>
          ))}
        </div>
      );
    }

    return (
      <div className='grid gap-2'>
        {value.map((entry, index) => (
          <section key={index} className='min-w-0 rounded-lg border bg-muted/20 p-3'>
            <p className='mb-2 text-xs font-semibold text-muted-foreground'>
              {isRecord(entry) ? itemTitle(entry, index) : `${index + 1}`}
            </p>
            {isRecord(entry) ? (
              <DetailRecord value={entry} depth={depth + 1} />
            ) : (
              <DetailValue value={entry} depth={depth + 1} />
            )}
          </section>
        ))}
      </div>
    );
  }

  return <DetailRecord value={value as Record<string, unknown>} depth={depth} />;
}

export function ApiRecordDetailDialog({
  open,
  onOpenChange,
  title,
  description,
  record,
  loading = false,
  error = '',
  actions
}: ApiRecordDetailDialogProps) {
  const { t } = useI18n();
  const entries = isRecord(record) ? Object.entries(record) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-4xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description ?? title}</DialogDescription>
        </DialogHeader>
        <div className='min-h-0 overflow-y-auto px-6 py-5'>
          {loading ? <p className='text-sm text-muted-foreground'>{t('branch.loading')}</p> : null}
          {error ? (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          ) : null}
          {!loading && !error && entries.length === 0 ? (
            <p className='text-sm text-muted-foreground'>—</p>
          ) : null}
          {!loading && !error && entries.length > 0 ? (
            <dl className='grid gap-3 sm:grid-cols-2'>
              {entries.map(([key, value]) => {
                const complex = value !== null && typeof value === 'object';
                return (
                  <div
                    key={key}
                    className={
                      complex
                        ? 'min-w-0 rounded-xl border bg-muted/10 p-3 sm:col-span-2'
                        : 'min-w-0 border-b px-1 pb-3'
                    }
                  >
                    <dt className='text-xs font-medium text-muted-foreground'>{label(key)}</dt>
                    <dd className='mt-2 min-w-0 break-words text-sm'>
                      <DetailValue value={value} />
                    </dd>
                  </div>
                );
              })}
            </dl>
          ) : null}
        </div>
        <DialogFooter className='mx-0 mb-0 border-t px-6 py-4'>
          {!loading && !error && actions}
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
