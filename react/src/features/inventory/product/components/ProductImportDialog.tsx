'use client';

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
import { useAppForm } from '@shared/lib/form';
import {
  createImportFileSchema,
  type ImportFileFormValues
} from '@shared/schemas/importFileSchema';
import type { ProductMutationPayload } from '@services/api/product/productTypes';

const defaultValues: ImportFileFormValues = { files: [] };

export function ProductImportDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectProductImportOpen);
  const status = useAppSelector(selectProductSaveStatus);
  const { t } = useI18n();
  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: createImportFileSchema({
        requiredMessage: t('product.management.import.csvRequired'),
        invalidTypeMessage: t('product.management.import.csvRequired'),
        extensions: ['.csv']
      })
    },
    onSubmit: async ({ value }) => {
      const records = parseCsv(await value.files[0].text());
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
  });

  function close() {
    dispatch(closeProductImport());
    form.reset();
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('product.management.import.title')}</DialogTitle>
          <DialogDescription>{t('product.management.import.description')}</DialogDescription>
        </DialogHeader>
        <form
          id='product-import-form'
          className='px-6 py-5'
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
                label={t('product.management.import.file')}
                description={t('product.management.import.hint')}
                maxFiles={1}
                required
              />
            )}
          />
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={close}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='product-import-form' disabled={status === 'loading'}>
              <Icons.upload data-icon='inline-start' />
              {t('product.management.action.import')}
            </form.SubmitButton>
          </form.AppForm>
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
        warehouseId: row.warehouseId ? Number(row.warehouseId) : undefined,
        packageCount: Number(row.packageCount || 1),
        muk: row.muk,
        sku: row.sku,
        barcode: row.barcode,
        description: row.description || row.name
      }
    ];
  });
}
