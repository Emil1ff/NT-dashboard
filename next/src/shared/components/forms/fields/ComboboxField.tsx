'use client';

import * as React from 'react';
import { Button } from '@shared/components/ui/Button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@shared/components/ui/Command';
import { Field, FieldDescription, FieldError, FieldLabel } from '@shared/components/ui/Field';
import { Popover, PopoverContent, PopoverTrigger } from '@shared/components/ui/Popover';
import { Icons } from '@shared/components/Icons';
import { cn } from '@shared/lib/utils';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@shared/lib/formContext';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

/** Searchable select — Popover + Command per the shadcn combobox pattern. */
export function ComboboxField({
  label,
  description,
  required,
  options,
  placeholder,
  searchPlaceholder,
  emptyMessage
}: BaseFieldProps & {
  options: { value: string; label: string; disabled?: boolean }[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
}) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const { t } = useSharedI18n();
  const [open, setOpen] = React.useState(false);
  const selected = options.find((o) => o.value === field.state.value);
  const listboxId = `${field.name}-listbox`;

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) field.handleBlur();
        }}
      >
        <PopoverTrigger
          render={
            <Button
              id={field.name}
              variant='outline'
              role='combobox'
              aria-controls={listboxId}
              aria-expanded={open}
              aria-invalid={isInvalid}
              aria-describedby={isInvalid ? `${field.name}-error` : undefined}
              className={cn(
                'w-full justify-between font-normal',
                !selected && 'text-muted-foreground'
              )}
            />
          }
        >
          {selected?.label ?? placeholder ?? t('common.select')}
          <Icons.chevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </PopoverTrigger>
        <PopoverContent className='w-(--anchor-width) p-0'>
          <Command>
            <CommandInput placeholder={searchPlaceholder ?? t('common.search')} />
            <CommandList id={listboxId}>
              <CommandEmpty>{emptyMessage ?? t('common.noResults')}</CommandEmpty>
              <CommandGroup>
                {options.map((opt) => (
                  <CommandItem
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                    keywords={[opt.label]}
                    onSelect={(next) => {
                      field.handleChange(next);
                      setOpen(false);
                    }}
                  >
                    <Icons.check
                      className={cn(
                        'mr-2 h-4 w-4',
                        field.state.value === opt.value ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    {opt.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
