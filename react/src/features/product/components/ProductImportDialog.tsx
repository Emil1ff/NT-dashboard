'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeProductImport,
  createProduct,
  selectProductImportOpen,
  selectProductSaveStatus
} from '@core/store/slices/productSlice';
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
import type { ProductMutationPayload } from '@services/api/product/productTypes';

export function ProductImportDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectProductImportOpen);
  const status = useAppSelector(selectProductSaveStatus);
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);

  function close() {
    dispatch(closeProductImport());
    setFile(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !file.name.toLowerCase().endsWith('.csv')) {
      toast.error(t('product.management.import.csvRequired'));
      return;
    }
    const records = parseCsv(await file.text());
    if (!records.length) {
      toast.error(t('product.management.import.empty'));
      return;
    }
    try {
      for (const record of records) await dispatch(createProduct(record)).unwrap();
      toast.success(t('product.management.import.success', { count: records.length }));
      close();
    } catch {
      toast.error(t('product.management.import.error'));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('product.management.import.title')}</DialogTitle>
          <DialogDescription>{t('product.management.import.description')}</DialogDescription>
        </DialogHeader>
        <form id='product-import-form' className='px-6 py-5' onSubmit={submit}>
          <Field>
            <FieldLabel htmlFor='product-import-file'>
              {t('product.management.import.file')}
            </FieldLabel>
            <Input
              id='product-import-file'
              type='file'
              accept='.csv,text/csv'
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            <FieldDescription>{t('product.management.import.hint')}</FieldDescription>
          </Field>
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button type='submit' form='product-import-form' disabled={status === 'loading'}>
            <Icons.upload data-icon='inline-start' />
            {t('product.management.action.import')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function parseCsv(content: string): ProductMutationPayload[] {
  const lines = content
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(Boolean);
  const headerLine = lines.shift();
  if (!headerLine) return [];
  const separator = headerLine.includes(';') ? ';' : ',';
  const headers = headerLine.split(separator).map((value) => value.trim());
  return lines.flatMap((line) => {
    const values = line.split(separator).map((value) => value.trim().replace(/^"|"$/g, ''));
    const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']));
    if (!row.name || !row.category) return [];
    const salePrice = Number(row.salePrice || row.price || 0);
    return [
      {
        name: row.name,
        category: row.category,
        price: salePrice,
        salePrice,
        purchasePrice: Number(row.purchasePrice || 0),
        stockQuantity: Number(row.stockQuantity || 0),
        packageCount: Number(row.packageCount || 1),
        muk: row.muk,
        sku: row.sku,
        barcode: row.barcode,
        description: row.description || row.name
      }
    ];
  });
}
