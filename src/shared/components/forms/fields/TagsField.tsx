'use client';

import * as React from 'react';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { Icons } from '@shared/components/Icons';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@shared/lib/formContext';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

/**
 * Free-text tag list over a `string[]` value. Use with `mode='array'` on the
 * `<form.AppField>` — Enter or the Add button pushes, badges remove.
 */
export function TagsField({
  label,
  description,
  required,
  placeholder
}: BaseFieldProps & { placeholder?: string }) {
  const field = useFieldContext<string[]>();
  const isInvalid = useFieldInvalid();
  const { t } = useSharedI18n();
  const [tagInput, setTagInput] = React.useState('');
  const values = field.state.value || [];

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !values.includes(tag)) {
      field.pushValue(tag);
      setTagInput('');
    }
  };

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel>
        {label}
        {required && ' *'}
      </FieldLabel>
      <div className='flex gap-2'>
        <Input
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder ?? t('form.tagsPlaceholder')}
          aria-label={`${t('common.add')} ${label.replace(/ \*$/, '')}`}
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? `${field.name}-error` : undefined}
        />
        <Button type='button' variant='secondary' onClick={addTag}>
          {t('common.add')}
        </Button>
      </div>
      {values.length > 0 && (
        <div className='flex flex-wrap gap-2'>
          {values.map((tag, idx) => (
            <Badge key={tag} variant='secondary' className='gap-1'>
              {tag}
              <button
                type='button'
                onClick={() => field.removeValue(idx)}
                aria-label={`${t('common.remove')} ${tag}`}
                className='hover:text-destructive ml-0.5'
              >
                <Icons.close className='h-3 w-3' />
              </button>
            </Badge>
          ))}
        </div>
      )}
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
