'use client';

import { useId, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import type { SalePaymentType } from '@services/api/sales/salesTypes';
import { Button } from '@shared/components/ui/Button';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { paymentCents, type SplitPaymentInputs } from '../checkoutPayments';
import { TouchKeypad } from './CheckoutTouchKeys';

export function CheckoutSplitPaymentFields({
  types,
  values,
  total,
  onChange,
  disabled,
  invalid
}: {
  types: SalePaymentType[];
  values: SplitPaymentInputs;
  total: number;
  onChange: (values: SplitPaymentInputs) => void;
  disabled: boolean;
  invalid: boolean;
}) {
  const { t } = useI18n();
  const groupId = useId();
  const [selected, setSelected] = useState<SalePaymentType>();
  const active = selected && types.includes(selected) ? selected : types[0];
  const otherCents = types
    .filter((type) => type !== active)
    .reduce((sum, type) => sum + paymentCents(values[type]), 0);
  const fillAmount = Math.max(0, paymentCents(total) - otherCents) / 100;

  function change(type: SalePaymentType, value: string) {
    const normalized = value.replace(',', '.');
    if (/^\d{0,8}(\.\d{0,2})?$/.test(normalized)) onChange({ ...values, [type]: normalized });
  }

  return (
    <div className='space-y-3'>
      <div className='grid items-start gap-4 sm:grid-cols-2'>
        <div className='space-y-3'>
          {types.map((type) => (
            <Field key={type}>
              <FieldLabel htmlFor={`${groupId}-${type}`}>{t(`sales.payment.${type}`)}</FieldLabel>
              <Input
                id={`${groupId}-${type}`}
                className='h-12 text-xl font-semibold tabular-nums md:text-xl'
                inputMode='decimal'
                value={values[type] ?? ''}
                onFocus={() => setSelected(type)}
                onChange={(event) => change(type, event.target.value)}
                disabled={disabled}
              />
            </Field>
          ))}
          {active && (
            <Button
              type='button'
              variant='outline'
              className='min-h-11 w-full'
              disabled={disabled}
              onClick={() => change(active, fillAmount.toFixed(2))}
            >
              {t('sales.checkout.fillPaymentRemainder')}
            </Button>
          )}
        </div>
        {active && (
          <div className='space-y-2'>
            <p className='text-sm font-medium text-muted-foreground'>
              {t(`sales.payment.${active}`)}
            </p>
            <TouchKeypad
              large
              value={values[active] ?? ''}
              onChange={(value) => change(active, value)}
              disabled={disabled}
            />
          </div>
        )}
      </div>
      {invalid && (
        <p role='alert' className='text-sm text-destructive'>
          {t('sales.checkout.invalidPaymentSplit')}
        </p>
      )}
    </div>
  );
}
