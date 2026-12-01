'use client';

import { useI18n } from '@core/i18n/I18nProvider';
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
}

function display(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? '✓' : '—';
  if (typeof value === 'object') {
    if (!Array.isArray(value)) {
      const relation = value as Record<string, unknown>;
      if (relation.name !== undefined || relation.label !== undefined) {
        return String(relation.name ?? relation.label);
      }
    }
    return JSON.stringify(value, null, 2);
  }
  return String(value);
}

function label(key: string): string {
  return key.replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase());
}

export function ApiRecordDetailDialog({
  open,
  onOpenChange,
  title,
  description,
  record,
  loading = false,
  error = ''
}: ApiRecordDetailDialogProps) {
  const { t } = useI18n();
  const entries =
    record && typeof record === 'object' && !Array.isArray(record)
      ? Object.entries(record as Record<string, unknown>)
      : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-3xl'>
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
            <dl className='grid gap-x-6 gap-y-4 sm:grid-cols-2'>
              {entries.map(([key, value]) => {
                const shown = display(value);
                return (
                  <div key={key} className='min-w-0 border-b pb-3'>
                    <dt className='text-xs font-medium text-muted-foreground'>{label(key)}</dt>
                    <dd className='mt-1 whitespace-pre-wrap break-words text-sm' title={shown}>
                      {shown}
                    </dd>
                  </div>
                );
              })}
            </dl>
          ) : null}
        </div>
        <DialogFooter className='mx-0 mb-0 border-t px-6 py-4'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
