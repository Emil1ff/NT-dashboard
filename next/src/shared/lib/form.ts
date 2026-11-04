'use client';

import { createFormHook } from '@tanstack/react-form';
import { fieldContext, formContext } from '@shared/lib/formContext';
import { TextField } from '@shared/components/forms/fields/TextField';
import { TextareaField } from '@shared/components/forms/fields/TextareaField';
import { SelectField } from '@shared/components/forms/fields/SelectField';
import { CheckboxField } from '@shared/components/forms/fields/CheckboxField';
import { SwitchField } from '@shared/components/forms/fields/SwitchField';
import { RadioGroupField } from '@shared/components/forms/fields/RadioGroupField';
import { SliderField } from '@shared/components/forms/fields/SliderField';
import { ComboboxField } from '@shared/components/forms/fields/ComboboxField';
import { DatePickerField, DateRangeField } from '@shared/components/forms/fields/DatePickerField';
import { OtpField } from '@shared/components/forms/fields/OtpField';
import { ColorField } from '@shared/components/forms/fields/ColorField';
import { FileUploadField } from '@shared/components/forms/fields/FileUploadField';
import { CheckboxGroupField } from '@shared/components/forms/fields/CheckboxGroupField';
import { TagsField } from '@shared/components/forms/fields/TagsField';
import { ToggleGroupField } from '@shared/components/forms/fields/ToggleGroupField';
import { SubmitButton } from '@shared/components/forms/SubmitButton';

/**
 * App-wide form hook — TanStack's createFormHook with the field components
 * registered. Fields render inside `form.AppField`:
 *
 * ```tsx
 * const form = useAppForm({ defaultValues, validators: { onSubmit: schema }, onSubmit });
 *
 * <form.AppField name='email'
 *   children={(field) => <field.TextField label='Email' type='email' />} />
 * ```
 *
 * Every component's markup is the shadcn TanStack Form doc anatomy — for
 * one-off custom fields, drop down to the raw `form.Field` render prop and
 * compose the `Field` primitives directly (see docs/forms.md).
 */
export const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    TextareaField,
    SelectField,
    CheckboxField,
    SwitchField,
    RadioGroupField,
    SliderField,
    ComboboxField,
    DatePickerField,
    DateRangeField,
    OtpField,
    ColorField,
    FileUploadField,
    CheckboxGroupField,
    TagsField,
    ToggleGroupField
  },
  formComponents: {
    SubmitButton
  }
});
