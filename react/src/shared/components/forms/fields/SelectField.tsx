'use client';

import { Field, FieldDescription, FieldError, FieldLabel } from '@shared/components/ui/Field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@shared/lib/formContext';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

export function SelectField({
  label,
  description,
  required,
  placeholder,
  alignItemWithTrigger = true,
  options,
  onValueChange
}: BaseFieldProps & {
  placeholder?: string;
  alignItemWithTrigger?: boolean;
  onValueChange?: (value: string) => void;
  options: { value: string; label: string; disabled?: boolean }[];
}) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const { t } = useSharedI18n();

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <Select
        name={field.name}
        items={options}
        value={field.state.value}
        onValueChange={(value) => {
          field.handleChange(value ?? '');
          onValueChange?.(value ?? '');
        }}
      >
        <SelectTrigger
          id={field.name}
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? `${field.name}-error` : undefined}
        >
          <SelectValue placeholder={placeholder ?? t('common.select')} />
        </SelectTrigger>
        <SelectContent align='start' alignItemWithTrigger={alignItemWithTrigger}>
          <SelectGroup>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
