'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeWarehouseForm,
  createWarehouse,
  selectWarehouseFormOpen,
  selectWarehouseFormRecord,
  selectWarehouseSaveStatus,
  updateWarehouse
} from '@core/store/slices/warehouseSlice';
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
import { FieldGroup, FieldLegend, FieldSet } from '@shared/components/ui/Field';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { useAppForm } from '@shared/lib/form';
import { getWarehouse } from '@services/api/warehouse/warehouseApi';
import type { Warehouse, WarehouseInput } from '@services/api/warehouse/warehouseTypes';
import { createWarehouseSchema, type WarehouseFormValues } from '../schemas/warehouseSchema';

function emptyValues(): WarehouseFormValues {
  return {
    name: '',
    email: '',
    phone: '',
    company: '',
    addressLine1: '',
    addressLine2: '',
    stores: '',
    barcode: '',
    priority: '1',
    isMain: false,
    status: 'active'
  };
}

function warehouseValues(warehouse: Warehouse): WarehouseFormValues {
  return {
    name: warehouse.name,
    email: warehouse.email,
    phone: warehouse.phone,
    company: warehouse.company,
    addressLine1: warehouse.addressLine1,
    addressLine2: warehouse.addressLine2,
    stores: warehouse.stores,
    barcode: warehouse.barcode,
    priority: String(warehouse.priority),
    isMain: warehouse.isMain,
    status: warehouse.status
  };
}

export function WarehouseFormDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectWarehouseFormOpen);
  const warehouse = useAppSelector(selectWarehouseFormRecord);
  const saveStatus = useAppSelector(selectWarehouseSaveStatus);
  const { t } = useI18n();
  const editing = warehouse !== null;
  const [detailWarehouse, setDetailWarehouse] = useState<Warehouse | null>(null);
  const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [loadError, setLoadError] = useState('');
  const form = useAppForm({
    defaultValues: emptyValues(),
    validators: { onSubmit: createWarehouseSchema(t, detailWarehouse?.barcode) },
    onSubmit: async ({ value }) => {
      const input: WarehouseInput = {
        ...value,
        barcode: value.barcode.trim(),
        priority: Number(value.priority)
      };
      try {
        if (warehouse && detailWarehouse?.id !== warehouse.id) {
          throw new Error(t('warehouse.updateError'));
        }
        if (warehouse) {
          await dispatch(
            updateWarehouse({
              id: warehouse.id,
              values: {
                ...input,
                barcode:
                  input.barcode === detailWarehouse?.barcode.trim() ? undefined : input.barcode
              }
            })
          ).unwrap();
        } else {
          await dispatch(createWarehouse(input)).unwrap();
        }
        toast.success(t(editing ? 'warehouse.updated' : 'warehouse.created'));
        form.reset();
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : t(editing ? 'warehouse.updateError' : 'warehouse.createError')
        );
      }
    }
  });

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setDetailWarehouse(null);
      setLoadError('');
      setLoadStatus(warehouse ? 'loading' : 'ready');
      form.reset(emptyValues());
    });
    if (!warehouse) return () => controller.abort();
    void getWarehouse(warehouse.id)
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!response.success || !response.warehouse) throw new Error(response.message);
        setDetailWarehouse(response.warehouse);
        form.reset(warehouseValues(response.warehouse));
        setLoadStatus('ready');
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : t('warehouse.updateError');
        setLoadError(message);
        setLoadStatus('error');
        toast.error(message);
      });
    return () => controller.abort();
  }, [form, open, t, warehouse]);

  function close() {
    dispatch(closeWarehouseForm());
    setDetailWarehouse(null);
    setLoadStatus('idle');
    setLoadError('');
    form.reset();
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-5xl [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(editing ? 'warehouse.form.editTitle' : 'warehouse.form.title')}
          </DialogTitle>
          <DialogDescription>
            {t(editing ? 'warehouse.form.editDescription' : 'warehouse.form.description')}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0 flex-1 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:w-3 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:bg-muted/80 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/55'>
          <form
            id='warehouse-form'
            className='px-6 py-5'
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
          >
            {loadStatus !== 'ready' ? (
              <div
                role={loadStatus === 'error' ? 'alert' : 'status'}
                className={
                  loadStatus === 'error'
                    ? 'text-destructive rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm'
                    : 'text-muted-foreground rounded-lg border p-4 text-sm'
                }
              >
                {loadStatus === 'error'
                  ? `${t('common.error')}: ${loadError}`
                  : t('common.loading')}
              </div>
            ) : (
              <FieldGroup className='gap-7'>
                <FieldSet>
                  <FieldLegend>{t('warehouse.section.details')}</FieldLegend>
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
                    <form.AppField
                      name='name'
                      children={(field) => (
                        <field.TextField label={t('warehouse.field.name')} required />
                      )}
                    />
                    <form.AppField
                      name='email'
                      children={(field) => (
                        <field.TextField label={t('customer.field.email')} type='email' />
                      )}
                    />
                    <form.AppField
                      name='phone'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.phone')}
                          type='tel'
                          placeholder='+994 50 000 00 00'
                        />
                      )}
                    />
                    <form.AppField
                      name='company'
                      children={(field) => <field.TextField label={t('customer.field.company')} />}
                    />
                    <form.AppField
                      name='addressLine1'
                      children={(field) => (
                        <field.TextField label={t('customer.field.addressLine1')} />
                      )}
                    />
                    <form.AppField
                      name='addressLine2'
                      children={(field) => (
                        <field.TextField label={t('customer.field.addressLine2')} />
                      )}
                    />
                    <form.AppField
                      name='stores'
                      children={(field) => (
                        <field.TextField
                          label={t('warehouse.field.stores')}
                          placeholder={t('warehouse.placeholder.stores')}
                        />
                      )}
                    />
                    <form.AppField
                      name='barcode'
                      children={(field) => (
                        <field.TextField
                          label={t('warehouse.field.barcode')}
                          required
                          inputMode='numeric'
                        />
                      )}
                    />
                    <form.Subscribe selector={(state) => state.values.barcode}>
                      {(barcode) => (
                        <div className='flex min-h-20 items-center gap-3 rounded-xl border bg-muted/30 px-4'>
                          <Icons.barcode className='size-10' aria-hidden='true' />
                          <div className='min-w-0'>
                            <p className='text-muted-foreground text-xs'>
                              {t('warehouse.barcode.preview')}
                            </p>
                            <p className='truncate font-mono text-sm'>{barcode || '—'}</p>
                          </div>
                        </div>
                      )}
                    </form.Subscribe>
                    <form.AppField
                      name='priority'
                      children={(field) => (
                        <field.TextField
                          label={t('warehouse.field.priority')}
                          description={t('warehouse.priority.description')}
                          required
                          inputMode='numeric'
                        />
                      )}
                    />
                    <form.AppField
                      name='isMain'
                      children={(field) => (
                        <field.CheckboxField label={t('warehouse.field.isMain')} />
                      )}
                    />
                    <form.AppField
                      name='status'
                      children={(field) => (
                        <field.RadioGroupField
                          label={t('customer.field.status')}
                          required
                          options={[
                            { value: 'active', label: t('customer.status.active') },
                            { value: 'inactive', label: t('customer.status.inactive') }
                          ]}
                        />
                      )}
                    />
                  </div>
                </FieldSet>
              </FieldGroup>
            )}
          </form>
        </ScrollArea>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' size='lg' onClick={close}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton
              form='warehouse-form'
              size='lg'
              disabled={
                saveStatus === 'loading' ||
                loadStatus !== 'ready' ||
                Boolean(warehouse && detailWarehouse?.id !== warehouse.id)
              }
            >
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
