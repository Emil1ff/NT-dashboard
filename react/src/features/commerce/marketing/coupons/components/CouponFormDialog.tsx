'use client';

import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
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
import type { CouponInput, CouponRecord } from '@services/api/marketing/coupons/couponTypes';
import { createCouponSchema, type CouponFormValues } from '../schemas/couponSchema';
import { generateMarketingBarcode } from '../../utils/generateMarketingBarcode';

function generateCouponCode() {
  return generateMarketingBarcode('6000');
}

function defaultValues(coupon?: CouponRecord | null): CouponFormValues {
  return {
    title: coupon?.title ?? '',
    code: coupon?.code ?? generateCouponCode(),
    discountType: coupon?.discountType ?? 'percent',
    discount: coupon?.discount ?? 0,
    startDate: coupon?.startDate ?? new Date().toISOString().slice(0, 10),
    endDate: coupon?.endDate ?? '',
    minimumPurchase: coupon?.minimumPurchase ?? 0,
    banner: [],
    status: coupon?.status ?? 'active'
  };
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result ?? '')), { once: true });
    reader.addEventListener('error', () => reject(reader.error), { once: true });
    reader.readAsDataURL(file);
  });
}

export function CouponFormDialog({
  open,
  onOpenChange,
  onSave,
  coupon
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: CouponInput) => Promise<void>;
  coupon?: CouponRecord | null;
}) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const form = useAppForm({
    defaultValues: defaultValues(coupon),
    validators: { onSubmit: createCouponSchema(t) },
    onSubmit: async ({ value }) => {
      setSubmitError('');
      setSaving(true);
      try {
        const bannerDataUrl = value.banner[0] ? await readImage(value.banner[0]) : undefined;
        await onSave({
          title: value.title,
          code: value.code,
          discountType: value.discountType,
          discount: value.discount,
          startDate: value.startDate,
          endDate: value.endDate,
          minimumPurchase: value.minimumPurchase,
          bannerName: value.banner[0]?.name ?? coupon?.bannerName ?? null,
          bannerDataUrl,
          status: value.status
        });
      } catch (error) {
        setSubmitError(error instanceof Error ? error.message : String(error));
      } finally {
        setSaving(false);
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-4xl [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {coupon ? t('marketing.coupon.title') : t('marketing.coupon.form.title')}
          </DialogTitle>
          <DialogDescription>{t('marketing.coupon.form.description')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0 flex-1 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:w-3 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:bg-muted/80 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/55'>
          <form
            id='coupon-form'
            className='px-6 py-5'
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
          >
            <FieldGroup className='gap-7'>
              <FieldSet className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300'>
                <FieldLegend>{t('marketing.coupon.form.section.details')}</FieldLegend>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  <form.AppField
                    name='title'
                    children={(field) => (
                      <field.TextField label={t('marketing.coupon.field.title')} required />
                    )}
                  />
                  <form.AppField
                    name='code'
                    children={(field) => (
                      <field.TextField
                        label={t('marketing.coupon.field.code')}
                        required
                        inputMode='numeric'
                      />
                    )}
                  />
                  <form.AppField
                    name='discountType'
                    children={(field) => (
                      <field.SelectField
                        label={t('marketing.coupon.field.discountType')}
                        options={[
                          { value: 'percent', label: t('marketing.coupon.discount.percent') },
                          { value: 'amount', label: t('marketing.coupon.discount.amount') }
                        ]}
                      />
                    )}
                  />
                  <form.AppField
                    name='discount'
                    children={(field) => (
                      <field.TextField
                        label={t('marketing.coupon.field.discount')}
                        type='number'
                        min={0}
                        step={0.01}
                      />
                    )}
                  />
                  <form.AppField
                    name='startDate'
                    children={(field) => (
                      <field.TextField label={t('marketing.coupon.field.startDate')} type='date' />
                    )}
                  />
                  <form.AppField
                    name='endDate'
                    children={(field) => (
                      <field.TextField label={t('marketing.coupon.field.endDate')} type='date' />
                    )}
                  />
                  <form.AppField
                    name='minimumPurchase'
                    children={(field) => (
                      <field.TextField
                        label={t('marketing.coupon.field.minimumPurchase')}
                        type='number'
                        min={0}
                        step={0.01}
                      />
                    )}
                  />
                  <form.AppField
                    name='banner'
                    children={(field) => (
                      <field.FileUploadField
                        label={t('marketing.coupon.field.banner')}
                        description={t('marketing.coupon.bannerHelp')}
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
              {submitError ? (
                <p role='alert' className='text-sm text-destructive'>
                  {submitError}
                </p>
              ) : null}
            </FieldGroup>
          </form>
        </ScrollArea>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='coupon-form' disabled={saving}>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
