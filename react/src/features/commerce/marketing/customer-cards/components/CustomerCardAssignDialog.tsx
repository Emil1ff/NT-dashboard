'use client';

import { useState } from 'react';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { loadCustomerLookupPage } from '@services/api/customer/customerApi';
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
  CustomerCardAssignmentOptions,
  CustomerCardRecord,
  MarketingCardBonusTier
} from '@services/api/marketing/customer-cards/customerCardTypes';
import {
  createCustomerCardAssignSchema,
  type CustomerCardAssignFormValues
} from '../schemas/customerCardAssignSchema';

interface CustomerCardAssignDialogProps {
  open: boolean;
  card: CustomerCardRecord;
  defaults: CustomerCardAssignmentOptions;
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
  defaults,
  saving,
  onOpenChange,
  onAssign
}: CustomerCardAssignDialogProps) {
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const [submitError, setSubmitError] = useState('');
  const { can } = useAccess();
  const editMethod = can('customer_card_create_edit.fields.bonus_method.update');
  const editPercent = can('customer_card_create_edit.fields.bonus_percent.update');
  const editTierBase = can('customer_card_create_edit.fields.bonus_percent_tier_base.update');
  const editTiers = can('customer_card_create_edit.fields.tiers.update');
  const editNote = can('customer_card_create_edit.fields.notes.update');
  const defaultValues: CustomerCardAssignFormValues = {
    customerId: '',
    bonusMethod: defaults.bonus_mode === 2 ? '2' : '1',
    bonusPercent: editPercent ? Number(defaults.bonus_percent ?? 1) : undefined,
    tierBase:
      defaults.bonus_percent_tier_base == null
        ? undefined
        : Number(defaults.bonus_percent_tier_base),
    tiers: (defaults.tiers ?? [])
      .map(({ min, max, percent }) => [min, max, percent].join(','))
      .join('\n'),
    note: defaults.notes ?? ''
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createCustomerCardAssignSchema(t, editTiers) },
    onSubmit: async ({ value }) => {
      setSubmitError('');
      try {
        await onAssign({
          customerId: Number(value.customerId),
          bonusMethod: editMethod ? (value.bonusMethod === '2' ? 2 : 1) : undefined,
          bonusPercent: value.bonusMethod === '1' && editPercent ? value.bonusPercent : undefined,
          bonusPercentTierBase:
            value.bonusMethod === '2' && editTierBase ? value.tierBase : undefined,
          tiers: value.bonusMethod === '2' && editTiers ? parseTiers(value.tiers) : undefined,
          note: editNote ? value.note : undefined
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
                <field.ComboboxField
                  label={t('marketing.cards.assign.customer')}
                  required
                  placeholder={t('marketing.cards.assign.selectCustomer')}
                  loadPage={loadCustomerLookupPage}
                  lookupKey={['customer-options', selectedBranch.id]}
                />
              )}
            />
            {editMethod && (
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
            )}
            <form.Subscribe selector={(state) => state.values.bonusMethod}>
              {(bonusMethod) =>
                bonusMethod === '1' ? (
                  editPercent ? (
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
                  ) : null
                ) : (
                  <>
                    {editTierBase && (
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
                    )}
                    {editTiers && (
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
                    )}
                  </>
                )
              }
            </form.Subscribe>
            {editNote && (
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
            )}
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
