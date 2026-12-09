'use client';

import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import {
  getModuleStoreDetails,
  requestStoreModule,
  type ModuleStoreEntry
} from '@services/api/management/module-store/moduleStoreApi';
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
import { moduleStoreRequestSchema } from '../schemas/moduleStoreRequestSchema';

export function ModuleStoreDetailsDialog({
  entry,
  onClose,
  onRequested
}: {
  entry: ModuleStoreEntry;
  onClose: () => void;
  onRequested: () => void;
}) {
  const { t, locale } = useI18n();
  const { access } = useAccess();
  const formId = useId();
  const details = useQuery({
    queryKey: ['module-store-details', access.branch_id, locale, entry.key],
    queryFn: ({ signal }) => getModuleStoreDetails(entry.key, signal),
    retry: false
  });
  const [error, setError] = useState('');
  const form = useAppForm({
    defaultValues: { contactNote: '' },
    validators: { onSubmit: moduleStoreRequestSchema },
    onSubmit: async ({ value }) => {
      setError('');
      try {
        await requestStoreModule(entry.key, value.contactNote.trim());
        toast.success(t('moduleStore.requested'));
        onRequested();
      } catch (error) {
        setError(error instanceof Error ? error.message : String(error));
      }
    }
  });
  const canRequest =
    entry.can_request &&
    (entry.availability === 'default' || entry.is_sellable) &&
    (entry.status === null || entry.status === 'rejected');

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-3xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{entry.name}</DialogTitle>
          <DialogDescription>{entry.summary || t('moduleStore.details')}</DialogDescription>
        </DialogHeader>
        <div className='min-h-0 space-y-4 overflow-y-auto px-6 py-5'>
          <div className='flex flex-wrap gap-3 text-sm'>
            <span>{t(`moduleStore.${entry.status ?? 'available'}`)}</span>
            {entry.price_label && (
              <span className='text-muted-foreground'>
                {[entry.price_label, entry.period_label].filter(Boolean).join(' · ')}
              </span>
            )}
          </div>
          {details.isPending && (
            <p role='status' className='text-sm text-muted-foreground'>
              {t('common.loading')}
            </p>
          )}
          {details.isError && (
            <p role='alert' className='text-sm text-destructive'>
              {details.error.message}
            </p>
          )}
          {details.data && (
            <div className='grid items-start gap-4 sm:grid-cols-2'>
              {(['actions', 'fields'] as const).map((kind) => {
                const groups = Object.entries(details.data[kind]);
                return (
                  groups.length > 0 && (
                    <section key={kind} className='rounded-lg border p-3'>
                      <h3 className='mb-2 font-medium'>{t(`moduleStore.${kind}`)}</h3>
                      {groups.map(([name, items]) => (
                        <details key={name} className='border-t py-2 text-sm'>
                          <summary className='cursor-pointer font-medium'>{name}</summary>
                          <ul className='mt-2 list-disc space-y-1 pl-5 text-muted-foreground'>
                            {items.map(({ label }, index) => (
                              <li key={index}>{label}</li>
                            ))}
                          </ul>
                        </details>
                      ))}
                    </section>
                  )
                );
              })}
            </div>
          )}
          {canRequest && (
            <form
              id={formId}
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void form.handleSubmit();
              }}
            >
              <form.AppField
                name='contactNote'
                children={(field) => (
                  <field.TextareaField label={t('moduleStore.note')} rows={3} maxLength={255} />
                )}
              />
              {error && (
                <p role='alert' className='mt-2 text-sm text-destructive'>
                  {error}
                </p>
              )}
            </form>
          )}
        </div>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={onClose}>
            {t('common.close')}
          </Button>
          {canRequest && (
            <form.AppForm>
              <form.SubmitButton form={formId}>{t('moduleStore.request')}</form.SubmitButton>
            </form.AppForm>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
