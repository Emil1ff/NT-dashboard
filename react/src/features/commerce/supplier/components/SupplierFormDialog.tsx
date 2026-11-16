'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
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
  country: 'az',
  region: '',
  city: '',
  postalCode: '',
  shortAddress: '',
  avatar: [],
  status: 'active'
};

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
    country: supplier.country,
    region: supplier.region,
    city: supplier.city,
    postalCode: supplier.postalCode,
    shortAddress: supplier.shortAddress,
    avatar: [],
    status: supplier.status
  };
}

export function SupplierFormDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectSupplierFormOpen);
  const supplier = useAppSelector(selectSupplierFormRecord);
  const saveStatus = useAppSelector(selectSupplierSaveStatus);
  const { t } = useI18n();
  const editing = supplier !== null;
  const countryOptions = [
    { value: 'az', label: t('customer.country.az') },
    { value: 'tr', label: t('customer.country.tr') },
    { value: 'ge', label: t('customer.country.ge') },
    { value: 'ru', label: t('customer.country.ru') }
  ];
  const regionOptions = [
    { value: 'Bakı', label: 'Bakı' },
    { value: 'Abşeron', label: 'Abşeron' },
    { value: 'Gəncə', label: 'Gəncə' }
  ];
  const cityOptions = [
    { value: 'Bakı', label: 'Bakı' },
    { value: 'Sumqayıt', label: 'Sumqayıt' },
    { value: 'Gəncə', label: 'Gəncə' }
  ];
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createSupplierSchema(t) },
    onSubmit: async ({ value }) => {
      const { avatar, ...fields } = value;
      const input: SupplierInput = {
        ...fields,
        avatarName: avatar[0]?.name ?? supplier?.avatarName ?? null
      };

      try {
        if (supplier) await dispatch(updateSupplier({ id: supplier.id, values: input })).unwrap();
        else await dispatch(createSupplier(input)).unwrap();
        toast.success(t(editing ? 'supplier.updated' : 'supplier.created'));
        form.reset();
      } catch {
        toast.error(t(editing ? 'supplier.updateError' : 'supplier.createError'));
      }
    }
  });

  useEffect(() => {
    if (!open) return;
    form.reset(supplier ? formValues(supplier) : defaultValues);
  }, [form, open, supplier]);

  function close() {
    dispatch(closeSupplierForm());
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
                      <field.SelectField
                        label={t('customer.field.country')}
                        options={countryOptions}
                        placeholder={t('customer.placeholder.select')}
                      />
                    )}
                  />
                  <form.AppField
                    name='region'
                    children={(field) => (
                      <field.SelectField
                        label={t('customer.field.region')}
                        options={regionOptions}
                        placeholder={t('customer.placeholder.select')}
                      />
                    )}
                  />
                  <form.AppField
                    name='city'
                    children={(field) => (
                      <field.SelectField
                        label={t('customer.field.city')}
                        options={cityOptions}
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
          </form>
        </ScrollArea>

        <DialogFooter className='mx-0 mb-0 shrink-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' size='lg' type='button' onClick={close}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='supplier-form' size='lg' disabled={saveStatus === 'loading'}>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
