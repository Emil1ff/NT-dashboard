'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeCustomerCreateDialog,
  createCustomer,
  openCustomerCreateDialog,
  selectCustomerCreateDialogOpen,
  selectCustomerFormCustomer,
  selectCustomerSaveStatus,
  updateCustomer
} from '@core/store/slices/customerSlice';
import { usePosBranch } from '@core/layout/PosBranchGate';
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
import { FieldGroup, FieldLegend, FieldSet } from '@shared/components/ui/Field';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { useAppForm } from '@shared/lib/form';
import type {
  CreateCustomerPayload,
  Customer,
  UpdateCustomerPayload
} from '@services/api/customer/customerTypes';
import { getCustomer } from '@services/api/customer/customerApi';
import { locationPage } from '@services/api/pos/posLocations';
import { createCustomerSchema, type CustomerFormValues } from '../schemas/customerSchema';

const emptyAddress = {
  line1: '',
  line2: '',
  country: '',
  region: '',
  city: '',
  postalCode: '',
  shortAddress: ''
};

const defaultValues: CustomerFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  company: '',
  position: '',
  source: '',
  address: { ...emptyAddress },
  billingSameAsAddress: true,
  billingAddress: { ...emptyAddress },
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

function getCustomerFormValues(customer: Customer): CustomerFormValues {
  const billingSameAsAddress =
    JSON.stringify(customer.address) === JSON.stringify(customer.billingAddress);

  return {
    firstName: customer.firstName,
    lastName: customer.lastName,
    email: customer.email,
    phone: customer.phone,
    password: '',
    confirmPassword: '',
    company: customer.company,
    position: customer.position,
    source: customer.source,
    address: {
      ...customer.address,
      country: customer.address.countryId ?? customer.address.country,
      region: customer.address.regionId ?? customer.address.region,
      city: customer.address.cityId ?? customer.address.city
    },
    billingSameAsAddress,
    billingAddress: {
      ...customer.billingAddress,
      country: customer.billingAddress.countryId ?? customer.billingAddress.country,
      region: customer.billingAddress.regionId ?? customer.billingAddress.region,
      city: customer.billingAddress.cityId ?? customer.billingAddress.city
    },
    avatar: [],
    status: customer.status
  };
}

const locationLoaders = {
  country: locationPage('countries', 'id'),
  region: locationPage('states', 'id'),
  city: locationPage('cities', 'id')
};

export function CustomerFormDialog() {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector(selectCustomerCreateDialogOpen);
  const selectedCustomer = useAppSelector(selectCustomerFormCustomer);
  const saveStatus = useAppSelector(selectCustomerSaveStatus);
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const isEditing = selectedCustomer !== null;
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [loadError, setLoadError] = useState('');
  const statusOptions = [
    { value: 'active', label: t('customer.status.active') },
    { value: 'inactive', label: t('customer.status.inactive') }
  ];

  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: createCustomerSchema(t, isEditing)
    },
    onSubmit: async ({ value }) => {
      const { avatar, confirmPassword: _confirmPassword, password, ...customerValues } = value;
      try {
        if (selectedCustomer && detailCustomer?.id !== selectedCustomer.id) {
          throw new Error(t('customer.updateError'));
        }
        const avatarDataUrl = avatar[0]
          ? await readAvatar(avatar[0], t('upload.failed'))
          : undefined;
        if (selectedCustomer) {
          const payload: UpdateCustomerPayload = {
            ...customerValues,
            avatarName:
              avatar[0]?.name ?? detailCustomer?.avatarName ?? selectedCustomer.avatarName,
            avatarDataUrl,
            ...(password && { password })
          };
          await dispatch(updateCustomer({ id: selectedCustomer.id, values: payload })).unwrap();
          toast.success(t('customer.updated'));
        } else {
          const payload: CreateCustomerPayload = {
            ...customerValues,
            password,
            avatarName: avatar[0]?.name ?? null,
            avatarDataUrl
          };
          await dispatch(createCustomer(payload)).unwrap();
          toast.success(t('customer.created'));
        }
        form.reset();
      } catch (error) {
        const message = typeof error === 'string' ? error : error instanceof Error ? error.message : '';
        toast.error(message || t(isEditing ? 'customer.updateError' : 'customer.createError'));
      }
    }
  });

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setDetailCustomer(null);
      setLoadError('');
      setLoadStatus('loading');
    });
    form.reset(defaultValues);
    const customerRequest = selectedCustomer
      ? getCustomer(selectedCustomer.id)
      : Promise.resolve(null);
    void customerRequest
      .then((response) => {
        if (controller.signal.aborted) return;
        if (selectedCustomer) {
          if (!response?.success || !response.customer) {
            throw new Error(response?.message ?? t('customer.updateError'));
          }
          setDetailCustomer(response.customer);
          form.reset(getCustomerFormValues(response.customer), { keepDefaultValues: true });
        }
        setLoadStatus('ready');
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : t('customer.updateError');
        setLoadError(message);
        setLoadStatus('error');
        toast.error(message);
      });

    return () => controller.abort();
  }, [form, isOpen, selectedCustomer, t]);

  useEffect(() => {
    if (isOpen) return;
    const timeout = window.setTimeout(() => {
      setDetailCustomer(null);
      setLoadStatus('idle');
      setLoadError('');
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [isOpen]);

  function handleOpenChange(open: boolean) {
    if (open) return;
    dispatch(closeCustomerCreateDialog());
    setDetailCustomer(null);
    setLoadStatus('idle');
    setLoadError('');
    form.reset();
  }

  return (
    <>
      <Button onClick={() => dispatch(openCustomerCreateDialog())}>
        <Icons.add data-icon='inline-start' aria-hidden='true' />
        {t('customer.add')}
      </Button>

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className='grid h-[calc(100dvh-2rem)] max-h-[52rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-4xl [&>[data-slot=dialog-close]]:size-8'>
          <DialogHeader className='shrink-0 border-b px-6 py-5 pr-12'>
            <DialogTitle>
              {isEditing ? t('customer.form.editTitle') : t('customer.form.title')}
            </DialogTitle>
            <DialogDescription>
              {isEditing ? t('customer.form.editDescription') : t('customer.form.description')}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className='min-h-0 flex-1 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:w-3 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:rounded-full [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:bg-muted/80 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/55 [&_[data-slot=scroll-area-viewport]]:[overflow-anchor:none] [&_[data-slot=scroll-area-viewport]]:overscroll-contain'>
            <form
              id='customer-create-form'
              className='px-6 py-5'
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                form.handleSubmit();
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
                    <FieldLegend>{t('customer.section.account')}</FieldLegend>
                    <FieldGroup>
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
                              required
                              type='email'
                              autoComplete='email'
                              spellCheck={false}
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
                              autoComplete='tel'
                              placeholder='+994 50 000 00 00'
                            />
                          )}
                        />
                        <form.AppField
                          name='password'
                          children={(field) => (
                            <field.TextField
                              label={t('customer.field.password')}
                              required={!isEditing}
                              type='password'
                              autoComplete='new-password'
                            />
                          )}
                        />
                        <form.AppField
                          name='confirmPassword'
                          children={(field) => (
                            <field.TextField
                              label={t('customer.field.confirmPassword')}
                              required={!isEditing}
                              type='password'
                              autoComplete='new-password'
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
                    </FieldGroup>
                  </FieldSet>

                  <FieldSet>
                    <FieldLegend>{t('customer.section.address')}</FieldLegend>
                    <FieldGroup>
                      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                        <form.AppField
                          name='address.line1'
                          children={(field) => (
                            <field.TextField
                              label={t('customer.field.addressLine1')}
                              autoComplete='address-line1'
                            />
                          )}
                        />
                        <form.AppField
                          name='address.line2'
                          children={(field) => (
                            <field.TextField
                              label={t('customer.field.addressLine2')}
                              autoComplete='address-line2'
                            />
                          )}
                        />
                        <form.AppField
                          name='address.country'
                          children={(field) => (
                            <field.ComboboxField
                              label={t('customer.field.country')}
                              loadPage={locationLoaders.country}
                              lookupKey={['locations', selectedBranch.id, 'countries', 'id']}
                              selectedLabel={detailCustomer?.address.country}
                              clearable
                              placeholder={t('customer.placeholder.select')}
                            />
                          )}
                        />
                        <form.AppField
                          name='address.region'
                          children={(field) => (
                            <field.ComboboxField
                              label={t('customer.field.region')}
                              loadPage={locationLoaders.region}
                              lookupKey={['locations', selectedBranch.id, 'states', 'id']}
                              selectedLabel={detailCustomer?.address.region}
                              clearable
                              placeholder={t('customer.placeholder.select')}
                            />
                          )}
                        />
                        <form.AppField
                          name='address.city'
                          children={(field) => (
                            <field.ComboboxField
                              label={t('customer.field.city')}
                              loadPage={locationLoaders.city}
                              lookupKey={['locations', selectedBranch.id, 'cities', 'id']}
                              selectedLabel={detailCustomer?.address.city}
                              clearable
                              placeholder={t('customer.placeholder.select')}
                            />
                          )}
                        />
                        <form.AppField
                          name='address.postalCode'
                          children={(field) => (
                            <field.TextField
                              label={t('customer.field.postalCode')}
                              autoComplete='postal-code'
                            />
                          )}
                        />
                      </div>
                      <form.AppField
                        name='address.shortAddress'
                        children={(field) => (
                          <field.TextareaField
                            label={t('customer.field.shortAddress')}
                            rows={3}
                            maxLength={500}
                            showCount
                          />
                        )}
                      />
                      <form.AppField
                        name='billingSameAsAddress'
                        children={(field) => (
                          <field.CheckboxField label={t('customer.field.billingSame')} />
                        )}
                      />
                    </FieldGroup>
                  </FieldSet>

                  <form.Subscribe selector={(state) => state.values.billingSameAsAddress}>
                    {(billingSameAsAddress) =>
                      billingSameAsAddress ? null : (
                        <FieldSet>
                          <FieldLegend>{t('customer.section.billingAddress')}</FieldLegend>
                          <FieldGroup>
                            <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                              <form.AppField
                                name='billingAddress.line1'
                                children={(field) => (
                                  <field.TextField label={t('customer.field.addressLine1')} />
                                )}
                              />
                              <form.AppField
                                name='billingAddress.line2'
                                children={(field) => (
                                  <field.TextField label={t('customer.field.addressLine2')} />
                                )}
                              />
                              <form.AppField
                                name='billingAddress.country'
                                children={(field) => (
                                  <field.ComboboxField
                                    label={t('customer.field.country')}
                                    loadPage={locationLoaders.country}
                                    lookupKey={['locations', selectedBranch.id, 'countries', 'id']}
                                    selectedLabel={detailCustomer?.billingAddress.country}
                                    clearable
                                    placeholder={t('customer.placeholder.select')}
                                  />
                                )}
                              />
                              <form.AppField
                                name='billingAddress.region'
                                children={(field) => (
                                  <field.ComboboxField
                                    label={t('customer.field.region')}
                                    loadPage={locationLoaders.region}
                                    lookupKey={['locations', selectedBranch.id, 'states', 'id']}
                                    selectedLabel={detailCustomer?.billingAddress.region}
                                    clearable
                                    placeholder={t('customer.placeholder.select')}
                                  />
                                )}
                              />
                              <form.AppField
                                name='billingAddress.city'
                                children={(field) => (
                                  <field.ComboboxField
                                    label={t('customer.field.city')}
                                    loadPage={locationLoaders.city}
                                    lookupKey={['locations', selectedBranch.id, 'cities', 'id']}
                                    selectedLabel={detailCustomer?.billingAddress.city}
                                    clearable
                                    placeholder={t('customer.placeholder.select')}
                                  />
                                )}
                              />
                              <form.AppField
                                name='billingAddress.postalCode'
                                children={(field) => (
                                  <field.TextField label={t('customer.field.postalCode')} />
                                )}
                              />
                            </div>
                            <form.AppField
                              name='billingAddress.shortAddress'
                              children={(field) => (
                                <field.TextareaField
                                  label={t('customer.field.shortAddress')}
                                  rows={3}
                                  maxLength={500}
                                />
                              )}
                            />
                          </FieldGroup>
                        </FieldSet>
                      )
                    }
                  </form.Subscribe>

                  <FieldSet>
                    <FieldLegend>{t('customer.section.profile')}</FieldLegend>
                    <FieldGroup>
                      <form.AppField
                        name='avatar'
                        children={(field) => (
                          <field.FileUploadField
                            label={t('customer.field.avatar')}
                            description={t('customer.field.avatarDescription')}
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
                            options={statusOptions}
                          />
                        )}
                      />
                    </FieldGroup>
                  </FieldSet>
                </FieldGroup>
              )}
            </form>
          </ScrollArea>

          <DialogFooter className='mx-0 mb-0 shrink-0 rounded-b-xl px-6 py-4'>
            <Button
              type='button'
              variant='outline'
              size='lg'
              className='min-w-24'
              onClick={() => handleOpenChange(false)}
            >
              {t('customer.cancel')}
            </Button>
            <form.AppForm>
              <form.SubmitButton
                type='submit'
                form='customer-create-form'
                size='lg'
                className='min-w-28'
                disabled={
                  saveStatus === 'loading' ||
                  loadStatus !== 'ready' ||
                  Boolean(selectedCustomer && detailCustomer?.id !== selectedCustomer.id)
                }
              >
                {isEditing ? t('customer.update') : t('customer.save')}
              </form.SubmitButton>
            </form.AppForm>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
