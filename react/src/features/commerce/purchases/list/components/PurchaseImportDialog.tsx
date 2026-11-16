'use client';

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

const defaultValues: ImportFileFormValues = { files: [] };

function downloadSample() {
  const content = '\uFEFFpurchaseNumber,supplier,warehouse,date,total\r\n';
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'purchase-import-sample.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export function PurchaseImportDialog({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: createImportFileSchema({
        requiredMessage: t('purchase.import.fileRequired'),
        invalidTypeMessage: t('purchase.import.fileRequired'),
        extensions: ['.csv', '.xls', '.xlsx']
      })
    },
    onSubmit: ({ value }) => {
      toast.success(t('purchase.import.success', { file: value.files[0].name }));
      form.reset();
      onOpenChange(false);
    }
  });

  function handleOpenChange(nextOpen: boolean) {
    onOpenChange(nextOpen);
    if (!nextOpen) form.reset();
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
          <Button type='button' variant='ghost' className='justify-start' onClick={downloadSample}>
            <Icons.download data-icon='inline-start' />
            {t('purchase.import.sample')}
          </Button>
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => handleOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='purchase-import-form'>
              <Icons.upload data-icon='inline-start' />
              {t('purchase.import.action')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
