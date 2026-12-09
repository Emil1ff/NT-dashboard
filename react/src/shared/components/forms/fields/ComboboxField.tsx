'use client';

import {
  LookupCombobox,
  type LookupComboboxOptions
} from '@shared/components/forms/LookupCombobox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@shared/components/ui/Field';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@shared/lib/formContext';

export function ComboboxField({
  label,
  description,
  required,
  ...options
}: BaseFieldProps & LookupComboboxOptions) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const errorId = isInvalid ? field.name + '-error' : undefined;

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <LookupCombobox
        {...options}
        id={field.name}
        value={field.state.value}
        onValueChange={field.handleChange}
        onBlur={field.handleBlur}
        isInvalid={isInvalid}
        errorId={errorId}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={errorId} errors={field.state.meta.errors} />}
    </Field>
  );
}
