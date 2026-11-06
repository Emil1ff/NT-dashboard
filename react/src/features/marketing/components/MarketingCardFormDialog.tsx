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
import type {
  MarketingCardInput,
  MarketingCardKind
} from '@services/api/marketing/marketingTypes';
import {
  createMarketingCardSchema,
  type MarketingCardFormValues
} from '../schemas/marketingSchema';

function defaultValues(kind: MarketingCardKind): MarketingCardFormValues {
  const prefix = kind === 'customer' ? '8000' : '7000';
  return {
    barcode: `${prefix}${String(Date.now()).slice(-15)}`,
    note: ''
  };
}

export function MarketingCardFormDialog({
  kind,
  open,
  onOpenChange,
  onSave
}: {
  kind: MarketingCardKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: MarketingCardInput) => Promise<void>;
}) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const form = useAppForm({
    defaultValues: defaultValues(kind),
    validators: { onSubmit: createMarketingCardSchema(t) },
    onSubmit: async ({ value }) => {
      setSaving(true);
      try {
        await onSave(value);
      } finally {
        setSaving(false);
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(
              kind === 'customer'
                ? 'marketing.customerCards.form.title'
                : 'marketing.giftCards.form.title'
            )}
          </DialogTitle>
          <DialogDescription>{t('marketing.cards.form.description')}</DialogDescription>
        </DialogHeader>
        <form
          id={`${kind}-card-form`}
          className='px-6 py-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <FieldGroup>
            <form.AppField
              name='barcode'
              children={(field) => (
                <field.TextField
                  label={t('marketing.cards.field.barcode')}
                  description={t('marketing.cards.barcodeHelp', {
                    prefix: kind === 'customer' ? '8000' : '7000'
                  })}
                  required
                  inputMode='numeric'
                />
              )}
            />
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
          </FieldGroup>
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form={`${kind}-card-form`} disabled={saving}>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
