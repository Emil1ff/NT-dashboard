'use client';

import * as React from 'react';
import { Field, FieldDescription, FieldLabel } from '@shared/components/ui/Field';
import { ToggleGroup } from '@shared/components/ui/ToggleGroup';
import { useFieldContext, type BaseFieldProps } from '@shared/lib/formContext';

/**
 * Multi-select toggle group over a `string[]` value. Pass `ToggleGroupItem`s
 * as children; use with `mode='array'` on the `<form.AppField>`.
 */
export function ToggleGroupField({
  label,
  description,
  children
}: Omit<BaseFieldProps, 'required'> & { children: React.ReactNode }) {
  const field = useFieldContext<string[]>();
  const labelId = `${field.name}-label`;

  return (
    <Field>
      <FieldLabel id={labelId}>{label}</FieldLabel>
      <ToggleGroup
        multiple
        variant='outline'
        aria-labelledby={labelId}
        value={field.state.value || []}
        onValueChange={(val) => field.handleChange(val)}
      >
        {children}
      </ToggleGroup>
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}
