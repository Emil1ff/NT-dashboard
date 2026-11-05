'use client';

import { useState } from 'react';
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
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';

export function ProductTransferDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectProductTransferOpen);
  const { t } = useI18n();
  const [warehouse, setWarehouse] = useState('central');
  const [quantity, setQuantity] = useState('1');

  function close() {
    dispatch(closeProductTransfer());
  }

  function submit() {
    toast.success(t('product.management.transfer.success', { count: quantity }));
    close();
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('product.management.transfer.title')}</DialogTitle>
          <DialogDescription>{t('product.management.transfer.description')}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-4 px-6 py-5'>
          <Field>
            <FieldLabel htmlFor='product-transfer-warehouse'>
              {t('management.field.warehouse')}
            </FieldLabel>
            <Select value={warehouse} onValueChange={(value) => setWarehouse(value ?? '')}>
              <SelectTrigger id='product-transfer-warehouse' className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='central'>Mərkəzi Texnologiya Anbarı</SelectItem>
                <SelectItem value='default'>Default Warehouse</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor='product-transfer-quantity'>
              {t('product.management.field.stockQuantity')}
            </FieldLabel>
            <Input
              id='product-transfer-quantity'
              type='number'
              min={1}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </Field>
        </div>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button type='button' onClick={submit}>
            {t('product.management.action.transfer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
