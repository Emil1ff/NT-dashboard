'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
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
import { useAppForm } from '@shared/lib/form';
import {
  createImportFileSchema,
  type ImportFileFormValues
} from '@shared/schemas/importFileSchema';
import {
  downloadPurchaseImportTemplate,
  importPurchases
} from '@services/api/purchase/purchaseApi';
import type { PurchaseResponse } from '@services/api/purchase/purchaseTypes';

const defaultValues: ImportFileFormValues = { files: [] };

export function PurchaseImportDialog({
  open,
  onOpenChange,
  onImported
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: (response: PurchaseResponse) => void;
}) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: createImportFileSchema({
        requiredMessage: t('purchase.import.fileRequired'),
        invalidTypeMessage: t('purchase.import.fileRequired'),
        extensions: ['.csv', '.xlsx']
      })
    },
    onSubmit: async ({ value }) => {
      setSaving(true);
      setError('');
      try {
        const response = await importPurchases(value.files[0]);
        onImported(response);
        toast.success(t('purchase.import.success', { file: value.files[0].name }));
        form.reset();
        onOpenChange(false);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : String(reason));
      } finally {
        setSaving(false);
      }
    }
  });

  async function downloadTemplate() {
    setDownloading(true);
    setError('');
    try {
      const { blob, fileName } = await downloadPurchaseImportTemplate();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setDownloading(false);
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      form.reset();
      setError('');
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('purchase.import.title')}</DialogTitle>
          <DialogDescription>{t('purchase.import.description')}</DialogDescription>
        </DialogHeader>
        <form
          id='purchase-import-form'
          className='grid gap-4 px-6 py-5'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          <form.AppField
            name='files'
            children={(field) => (
              <field.FileUploadField
                label={t('purchase.import.file')}
                description={t('purchase.import.help')}
                maxFiles={1}
                required
              />
            )}
          />
          <Button
            type='button'
            variant='ghost'
            className='justify-start'
            disabled={downloading}
            onClick={() => void downloadTemplate()}
          >
            <Icons.download data-icon='inline-start' />
            {t('purchase.import.sample')}
          </Button>
          {error ? (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          ) : null}
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => handleOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='purchase-import-form' disabled={saving}>
              <Icons.upload data-icon='inline-start' />
              {t('purchase.import.action')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
