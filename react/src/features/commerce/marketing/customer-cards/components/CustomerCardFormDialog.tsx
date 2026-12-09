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
import { FieldGroup } from '@shared/components/ui/Field';
import { useAppForm } from '@shared/lib/form';
import type { CustomerCardInput } from '@services/api/marketing/customer-cards/customerCardTypes';
import {
  createCustomerCardSchema,
  type CustomerCardFormValues
} from '../schemas/customerCardSchema';
import { generateMarketingBarcode } from '../../utils/generateMarketingBarcode';

function defaultValues(): CustomerCardFormValues {
  return {
    barcode: generateMarketingBarcode('8000'),
    note: ''
  };
}

export function CustomerCardFormDialog({
  open,
  canEditBarcode,
  canEditNote,
  onOpenChange,
  onSave
}: {
  open: boolean;
  canEditBarcode: boolean;
  canEditNote: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: CustomerCardInput) => Promise<void>;
}) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const form = useAppForm({
    defaultValues: defaultValues(),
    validators: { onSubmit: createCustomerCardSchema(t, canEditBarcode) },
    onSubmit: async ({ value }) => {
      setSubmitError('');
      setSaving(true);
      try {
        await onSave({
          barcode: canEditBarcode ? value.barcode : undefined,
          note: canEditNote ? value.note : undefined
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
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('marketing.customerCards.form.title')}</DialogTitle>
          <DialogDescription>{t('marketing.cards.form.description')}</DialogDescription>
        </DialogHeader>
        <form
          id='customer-card-form'
          className='px-6 py-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <FieldGroup>
            {canEditBarcode ? (
              <form.AppField
                name='barcode'
                children={(field) => (
                  <field.TextField
                    label={t('marketing.cards.field.barcode')}
                    description={t('marketing.cards.barcodeHelp', { prefix: '8000' })}
                    required
                    inputMode='numeric'
                  />
                )}
              />
            ) : null}
            {canEditNote ? (
              <form.AppField
                name='note'
                children={(field) => (
                  <field.TextareaField
                    label={t('marketing.cards.field.note')}
                    rows={4}
                    maxLength={500}
                    showCount
                  />
                )}
              />
            ) : null}
            {submitError ? (
              <p role='alert' className='text-sm text-destructive'>
                {submitError}
              </p>
            ) : null}
          </FieldGroup>
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='customer-card-form' disabled={saving}>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
