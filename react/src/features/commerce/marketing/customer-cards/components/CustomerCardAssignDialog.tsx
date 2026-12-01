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
  CustomerCardAssignInput,
  CustomerCardRecord,
  MarketingCardBonusTier,
  MarketingCustomerOption
} from '@services/api/marketing/customer-cards/customerCardTypes';
import {
  createCustomerCardAssignSchema,
  type CustomerCardAssignFormValues
} from '../schemas/customerCardAssignSchema';

interface CustomerCardAssignDialogProps {
  open: boolean;
  card: CustomerCardRecord;
  customers: MarketingCustomerOption[];
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  onAssign: (values: CustomerCardAssignInput) => Promise<void>;
}

function parseTiers(value: string): MarketingCardBonusTier[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [minimum, maximum, percent] = line.split(',').map((part) => part.trim());
      const normalizedPercent = Number(percent);
      const min = minimum === '' ? null : Number(minimum);
      const max = maximum === '' ? null : Number(maximum);
      if (
        !Number.isFinite(normalizedPercent) ||
        normalizedPercent < 0 ||
        normalizedPercent > 100 ||
        (min !== null && !Number.isFinite(min)) ||
        (max !== null && !Number.isFinite(max))
      )
        throw new Error('Each tier must use: minimum, maximum, percent');
      return { min, max, percent: normalizedPercent };
    });
}

export function CustomerCardAssignDialog({
  open,
  card,
  customers,
  saving,
  onOpenChange,
  onAssign
}: CustomerCardAssignDialogProps) {
  const { t } = useI18n();
  const [submitError, setSubmitError] = useState('');
  const defaults: CustomerCardAssignFormValues = {
    customerId: '',
    bonusMethod: String(card.bonusMethod) as '1' | '2',
    bonusPercent: card.bonusPercent === undefined ? '' : String(card.bonusPercent),
    tierBase: '',
    tiers: '',
    note: card.note ?? ''
  };
  const form = useAppForm({
    defaultValues: defaults,
    validators: { onSubmit: createCustomerCardAssignSchema(t) },
    onSubmit: async ({ value }) => {
      setSubmitError('');
      try {
        await onAssign({
          customerId: Number(value.customerId),
          bonusMethod: value.bonusMethod === '2' ? 2 : 1,
          bonusPercent: Number(value.bonusPercent),
          bonusPercentTierBase: value.tierBase ? Number(value.tierBase) : undefined,
          tiers: value.bonusMethod === '2' ? parseTiers(value.tiers) : [],
          note: value.note
        });
      } catch (reason) {
        setSubmitError(reason instanceof Error ? reason.message : String(reason));
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('marketing.cards.assign.title')}</DialogTitle>
          <DialogDescription>{card.barcode}</DialogDescription>
        </DialogHeader>
        <form
          id='customer-card-assign-form'
          className='min-h-0 overflow-y-auto px-6 py-5'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <FieldGroup>
            <form.AppField
              name='customerId'
              children={(field) => (
                <field.SelectField
                  label={t('marketing.cards.assign.customer')}
                  required
                  placeholder={t('marketing.cards.assign.selectCustomer')}
                  options={customers.map((customer) => ({
                    value: String(customer.id),
                    label: customer.name
                  }))}
                />
              )}
            />
            <form.AppField
              name='bonusMethod'
              children={(field) => (
                <field.SelectField
                  label={t('marketing.cards.assign.bonusMethod')}
                  required
                  options={[
                    { value: '1', label: t('marketing.cards.assign.fixed') },
                    { value: '2', label: t('marketing.cards.assign.tiered') }
                  ]}
                />
              )}
            />
            <form.Subscribe selector={(state) => state.values.bonusMethod}>
              {(bonusMethod) =>
                bonusMethod === '1' ? (
                  <form.AppField
                    name='bonusPercent'
                    children={(field) => (
                      <field.TextField
                        type='number'
                        min={0}
                        max={100}
                        step='0.01'
                        label={t('marketing.cards.assign.bonusPercent')}
                        required
                      />
                    )}
                  />
                ) : (
                  <>
                    <form.AppField
                      name='tierBase'
                      children={(field) => (
                        <field.TextField
                          type='number'
                          min={0}
                          max={100}
                          step='0.01'
                          label={t('marketing.cards.assign.tierBase')}
                        />
                      )}
                    />
                    <form.AppField
                      name='tiers'
                      children={(field) => (
                        <field.TextareaField
                          label={t('marketing.cards.assign.tiers')}
                          description={t('marketing.cards.assign.tiersHelp')}
                          placeholder={'0,100,1\n100,,2'}
                          required
                          rows={4}
                        />
                      )}
                    />
                  </>
                )
              }
            </form.Subscribe>
            <form.AppField
              name='note'
              children={(field) => (
                <field.TextareaField
                  label={t('marketing.cards.field.note')}
                  rows={3}
                  maxLength={1000}
                  showCount
                />
              )}
            />
            {submitError ? (
              <p role='alert' className='text-sm text-destructive'>
                {submitError}
              </p>
            ) : null}
          </FieldGroup>
        </form>
        <DialogFooter className='mx-0 mb-0 border-t px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='customer-card-assign-form' disabled={saving}>
              {t('marketing.cards.assign.action')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
