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
import { Field, FieldDescription, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';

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
  const [file, setFile] = useState<File | null>(null);

  function submit() {
    if (!file) {
      toast.error(t('purchase.import.fileRequired'));
      return;
    }
    toast.success(t('purchase.import.success', { file: file.name }));
    setFile(null);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('purchase.import.title')}</DialogTitle>
          <DialogDescription>{t('purchase.import.description')}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-4 px-6 py-5'>
          <Field>
            <FieldLabel htmlFor='purchase-import-file'>{t('purchase.import.file')}</FieldLabel>
            <Input
              id='purchase-import-file'
              type='file'
              accept='.csv,.xls,.xlsx'
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            <FieldDescription>{t('purchase.import.help')}</FieldDescription>
          </Field>
          <Button type='button' variant='ghost' className='justify-start' onClick={downloadSample}>
            <Icons.download data-icon='inline-start' />
            {t('purchase.import.sample')}
          </Button>
        </div>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type='button' onClick={submit}>
            <Icons.upload data-icon='inline-start' />
            {t('purchase.import.action')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
