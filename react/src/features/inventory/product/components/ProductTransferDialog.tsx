'use client';

import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { closeProductTransfer, selectProductTransferOpen } from '@core/store/slices/productSlice';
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
  createProductTransferSchema,
  type ProductTransferFormValues
} from '../schemas/productManagementSchema';

const defaultValues: ProductTransferFormValues = {
  warehouse: 'central',
  quantity: 1
};

export function ProductTransferDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectProductTransferOpen);
  const { t } = useI18n();
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createProductTransferSchema(t) },
    onSubmit: ({ value }) => {
      toast.success(t('product.management.transfer.success', { count: value.quantity }));
      close();
    }
  });

  function close() {
    dispatch(closeProductTransfer());
    form.reset();
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('product.management.transfer.title')}</DialogTitle>
          <DialogDescription>{t('product.management.transfer.description')}</DialogDescription>
        </DialogHeader>
        <form
          id='product-transfer-form'
          className='grid gap-4 px-6 py-5'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          <form.AppField
            name='warehouse'
            children={(field) => (
              <field.SelectField
                label={t('management.field.warehouse')}
                required
                options={[
                  { value: 'central', label: 'Mərkəzi Texnologiya Anbarı' },
                  { value: 'default', label: 'Default Warehouse' }
                ]}
              />
            )}
          />
          <form.AppField
            name='quantity'
            children={(field) => (
              <field.TextField
                label={t('product.management.field.stockQuantity')}
                type='number'
                min={1}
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
            <form.SubmitButton form='product-transfer-form'>
              {t('product.management.action.transfer')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
