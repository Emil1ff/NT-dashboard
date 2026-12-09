'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeSupplierForm,
  createSupplier,
  selectSupplierFormOpen,
  selectSupplierFormRecord,
  selectSupplierSaveStatus,
  updateSupplier
} from '@core/store/slices/supplierSlice';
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
import type { Supplier, SupplierInput } from '@services/api/supplier/supplierTypes';
import { getSupplier } from '@services/api/supplier/supplierApi';
import { locationPage } from '@services/api/pos/posLocations';
import { createSupplierSchema, type SupplierFormValues } from '../schemas/supplierSchema';

const defaultValues: SupplierFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  company: '',
  position: '',
  addressLine1: '',
  addressLine2: '',
  country: '',
  region: '',
  city: '',
  postalCode: '',
  shortAddress: '',
  avatar: [],
  status: 'active'
};

function readAvatar(file: File, errorMessage: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result)), { once: true });
    reader.addEventListener('error', () => reject(new Error(errorMessage)), { once: true });
    reader.readAsDataURL(file);
  });
}

function formValues(supplier: Supplier): SupplierFormValues {
  return {
    firstName: supplier.firstName,
    lastName: supplier.lastName,
    email: supplier.email,
    phone: supplier.phone,
    company: supplier.company,
    position: supplier.position,
    addressLine1: supplier.addressLine1,
    addressLine2: supplier.addressLine2,
    country: supplier.countryId ?? supplier.country,
    region: supplier.regionId ?? supplier.region,
    city: supplier.cityId ?? supplier.city,
    postalCode: supplier.postalCode,
    shortAddress: supplier.shortAddress,
    avatar: [],
    status: supplier.status
  };
}

const locationLoaders = {
  country: locationPage('countries', 'id'),
  region: locationPage('states', 'id'),
  city: locationPage('cities', 'id')
};

export function SupplierFormDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectSupplierFormOpen);
  const supplier = useAppSelector(selectSupplierFormRecord);
  const saveStatus = useAppSelector(selectSupplierSaveStatus);
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const editing = supplier !== null;
  const [detailSupplier, setDetailSupplier] = useState<Supplier | null>(null);
  const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [loadError, setLoadError] = useState('');
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createSupplierSchema(t) },
    onSubmit: async ({ value }) => {
      const { avatar, ...fields } = value;
      try {
        if (supplier && detailSupplier?.id !== supplier.id)
          throw new Error(t('supplier.updateError'));
        const avatarDataUrl = avatar[0]
          ? await readAvatar(avatar[0], t('upload.failed'))
          : undefined;
        const input: SupplierInput = {
          ...fields,
          avatarName: avatar[0]?.name ?? detailSupplier?.avatarName ?? supplier?.avatarName ?? null,
          avatarDataUrl
        };
        if (supplier) await dispatch(updateSupplier({ id: supplier.id, values: input })).unwrap();
        else await dispatch(createSupplier(input)).unwrap();
        toast.success(t(editing ? 'supplier.updated' : 'supplier.created'));
        form.reset();
      } catch (error) {
        const message = typeof error === 'string' ? error : error instanceof Error ? error.message : '';
        toast.error(message || t(editing ? 'supplier.updateError' : 'supplier.createError'));
      }
    }
  });

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setDetailSupplier(null);
      setLoadError('');
      setLoadStatus('loading');
    });
    form.reset(defaultValues);
    const supplierRequest = supplier ? getSupplier(supplier.id) : Promise.resolve(null);
    void supplierRequest
      .then((response) => {
        if (controller.signal.aborted) return;
        if (supplier) {
          if (!response?.success || !response.supplier) {
            throw new Error(response?.message ?? t('supplier.updateError'));
          }
          setDetailSupplier(response.supplier);
          form.reset(formValues(response.supplier), { keepDefaultValues: true });
        }
        setLoadStatus('ready');
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : t('supplier.updateError');
        setLoadError(message);
        setLoadStatus('error');
        toast.error(message);
      });

    return () => controller.abort();
  }, [form, open, supplier, t]);

  useEffect(() => {
    if (open) return;
    const timeout = window.setTimeout(() => {
      setDetailSupplier(null);
      setLoadStatus('idle');
      setLoadError('');
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [open]);

  function close() {
    dispatch(closeSupplierForm());
    setDetailSupplier(null);
    setLoadStatus('idle');
    setLoadError('');
    form.reset();
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent className='grid h-[calc(100dvh-2rem)] max-h-[52rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-5xl [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='shrink-0 border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(editing ? 'supplier.form.editTitle' : 'supplier.form.title')}
          </DialogTitle>
          <DialogDescription>
            {t(editing ? 'supplier.form.editDescription' : 'supplier.form.description')}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className='min-h-0 flex-1 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:w-3 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:rounded-full [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:bg-muted/80 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/55'>
          <form
            id='supplier-form'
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
                  <FieldLegend>{t('supplier.section.contact')}</FieldLegend>
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <form.AppField
                      name='firstName'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.firstName')}
                          required
                          autoComplete='given-name'
                        />
                      )}
                    />
                    <form.AppField
                      name='lastName'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.lastName')}
                          required
                          autoComplete='family-name'
                        />
                      )}
                    />
                    <form.AppField
                      name='email'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.email')}
                          type='email'
                          autoComplete='email'
                        />
                      )}
                    />
                    <form.AppField
                      name='phone'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.phone')}
                          required
                          type='tel'
                          placeholder='+994 50 000 00 00'
                          autoComplete='tel'
                        />
                      )}
                    />
                    <form.AppField
                      name='company'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.company')}
                          autoComplete='organization'
                        />
                      )}
                    />
                    <form.AppField
                      name='position'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.position')}
                          autoComplete='organization-title'
                        />
                      )}
                    />
                  </div>
                </FieldSet>

                <FieldSet>
                  <FieldLegend>{t('customer.section.address')}</FieldLegend>
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <form.AppField
                      name='addressLine1'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.addressLine1')}
                          autoComplete='address-line1'
                        />
                      )}
                    />
                    <form.AppField
                      name='addressLine2'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.addressLine2')}
                          autoComplete='address-line2'
                        />
                      )}
                    />
                    <form.AppField
                      name='country'
                      children={(field) => (
                        <field.ComboboxField
                          label={t('customer.field.country')}
                          loadPage={locationLoaders.country}
                          lookupKey={['locations', selectedBranch.id, 'countries', 'id']}
                          selectedLabel={detailSupplier?.country}
                          clearable
                          placeholder={t('customer.placeholder.select')}
                        />
                      )}
                    />
                    <form.AppField
                      name='region'
                      children={(field) => (
                        <field.ComboboxField
                          label={t('customer.field.region')}
                          loadPage={locationLoaders.region}
                          lookupKey={['locations', selectedBranch.id, 'states', 'id']}
                          selectedLabel={detailSupplier?.region}
                          clearable
                          placeholder={t('customer.placeholder.select')}
                        />
                      )}
                    />
                    <form.AppField
                      name='city'
                      children={(field) => (
                        <field.ComboboxField
                          label={t('customer.field.city')}
                          loadPage={locationLoaders.city}
                          lookupKey={['locations', selectedBranch.id, 'cities', 'id']}
                          selectedLabel={detailSupplier?.city}
                          clearable
                          placeholder={t('customer.placeholder.select')}
                        />
                      )}
                    />
                    <form.AppField
                      name='postalCode'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.postalCode')}
                          autoComplete='postal-code'
                        />
                      )}
                    />
                  </div>
                  <form.AppField
                    name='shortAddress'
                    children={(field) => (
                      <field.TextareaField
                        label={t('customer.field.shortAddress')}
                        rows={3}
                        maxLength={500}
                        showCount
                      />
                    )}
                  />
                </FieldSet>

                <FieldSet>
                  <FieldLegend>{t('supplier.section.profile')}</FieldLegend>
                  <div className='grid grid-cols-1 gap-5 md:grid-cols-2'>
                    <form.AppField
                      name='avatar'
                      children={(field) => (
                        <field.FileUploadField
                          label={t('customer.field.avatar')}
                          description={t('supplier.avatar.description')}
                          maxFiles={1}
                          maxSize={300 * 1024}
                        />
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

        <DialogFooter className='mx-0 mb-0 shrink-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' size='lg' type='button' onClick={close}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton
              form='supplier-form'
              size='lg'
              disabled={
                saveStatus === 'loading' ||
                loadStatus !== 'ready' ||
                Boolean(supplier && detailSupplier?.id !== supplier.id)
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
