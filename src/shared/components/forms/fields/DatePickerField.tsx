'use client';

import * as React from 'react';
import { Button } from '@shared/components/ui/Button';
import { Calendar } from '@shared/components/ui/Calendar';
import { Field, FieldDescription, FieldError, FieldLabel } from '@shared/components/ui/Field';
import { Popover, PopoverContent, PopoverTrigger } from '@shared/components/ui/Popover';
import { Icons } from '@shared/components/Icons';
import { cn } from '@shared/lib/utils';
import type { DateRange } from 'react-day-picker';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@shared/lib/formContext';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

/** Single date — Popover + Calendar per the shadcn date-picker pattern. */
export function DatePickerField({
  label,
  description,
  required,
  placeholder,
  disabledDates
}: BaseFieldProps & {
  placeholder?: string;
  disabledDates?: (date: Date) => boolean;
}) {
  const field = useFieldContext<Date | undefined>();
  const isInvalid = useFieldInvalid();
  const { locale, t } = useSharedI18n();
  const dateFormatter = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'long' }),
    [locale]
  );

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <Popover>
        <PopoverTrigger
          render={
            <Button
              id={field.name}
              variant='outline'
              aria-invalid={isInvalid}
              aria-describedby={isInvalid ? `${field.name}-error` : undefined}
              className={cn(
                'w-full justify-start text-left font-normal',
                !field.state.value && 'text-muted-foreground'
              )}
            />
          }
        >
          <Icons.calendar className='mr-2 h-4 w-4' />
          {field.state.value ? (
            dateFormatter.format(field.state.value)
          ) : (
            <span>{placeholder ?? t('form.pickDate')}</span>
          )}
        </PopoverTrigger>
        <PopoverContent className='w-auto p-0' align='start'>
          <Calendar
            mode='single'
            selected={field.state.value}
            onSelect={(date) => field.handleChange(date)}
            disabled={disabledDates}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}

/** Date range — two-month Calendar in range mode. */
export function DateRangeField({
  label,
  description,
  required,
  placeholder
}: BaseFieldProps & { placeholder?: string }) {
  const field = useFieldContext<DateRange | undefined>();
  const isInvalid = useFieldInvalid();
  const range = field.state.value;
  const { locale, t } = useSharedI18n();
  const dateFormatter = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }),
    [locale]
  );

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <Popover>
        <PopoverTrigger
          render={
            <Button
              id={field.name}
              variant='outline'
              aria-invalid={isInvalid}
              aria-describedby={isInvalid ? `${field.name}-error` : undefined}
              className={cn(
                'w-full justify-start text-left font-normal',
                !range?.from && 'text-muted-foreground'
              )}
            />
          }
        >
          <Icons.calendar className='mr-2 h-4 w-4' />
          {range?.from ? (
            range.to ? (
              <>
                {dateFormatter.format(range.from)} - {dateFormatter.format(range.to)}
              </>
            ) : (
              dateFormatter.format(range.from)
            )
          ) : (
            <span>{placeholder ?? t('form.pickDateRange')}</span>
          )}
        </PopoverTrigger>
        <PopoverContent className='w-auto p-0' align='start'>
          <Calendar
            mode='range'
            selected={range}
            onSelect={field.handleChange}
            numberOfMonths={2}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
