'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import type { LookupOption, LookupPageLoader } from '@shared/lib/lookupPage';
import { Button } from '@shared/components/ui/Button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@shared/components/ui/Command';
import { Popover, PopoverContent, PopoverTrigger } from '@shared/components/ui/Popover';
import { Icons } from '@shared/components/Icons';
import { cn } from '@shared/lib/utils';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

export interface LookupComboboxOptions {
  options?: LookupOption[];
  loadPage?: LookupPageLoader;
  lookupKey?: readonly unknown[];
  selectedLabel?: string;
  clearable?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
}

export function LookupCombobox({
  id,
  value,
  onValueChange,
  onBlur,
  options,
  loadPage,
  lookupKey,
  selectedLabel,
  clearable,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  isInvalid,
  errorId
}: LookupComboboxOptions & {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  onBlur?: () => void;
  isInvalid?: boolean;
  errorId?: string;
}) {
  const { t } = useSharedI18n();
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [request, setRequest] = React.useState({ search: '', page: 1 });
  const [chosen, setChosen] = React.useState<LookupOption>();
  React.useEffect(() => {
    if (!loadPage || search.trim() === request.search) return;
    const timer = window.setTimeout(() => setRequest({ search: search.trim(), page: 1 }), 250);
    return () => window.clearTimeout(timer);
  }, [loadPage, request.search, search]);

  const page = useQuery({
    queryKey: ['form-lookup', lookupKey, request.search, request.page],
    queryFn: ({ signal }) => loadPage!({ ...request, signal }),
    enabled: !!loadPage && open && search.trim() === request.search,
    staleTime: 30_000,
    retry: false
  });
  const visibleOptions = loadPage ? (page.data?.options ?? []) : (options ?? []);
  const selected =
    visibleOptions.find((option) => option.value === value) ??
    (chosen?.value === value ? chosen : undefined);
  const displayLabel = selected?.label ?? (loadPage && value ? selectedLabel || value : undefined);
  const pending = !!loadPage && (page.isFetching || search.trim() !== request.search);

  const instanceId = React.useId();
  const listboxId = instanceId + '-listbox';

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) onBlur?.();
      }}
    >
      <PopoverTrigger
        render={
          <Button
            id={id}
            variant='outline'
            role='combobox'
            aria-controls={listboxId}
            aria-expanded={open}
            aria-invalid={isInvalid}
            aria-describedby={errorId}
            className={cn(
              'w-full justify-between font-normal',
              !displayLabel && 'text-muted-foreground'
            )}
          />
        }
      >
        {displayLabel ?? placeholder ?? t('common.select')}
        <Icons.chevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
      </PopoverTrigger>
      <PopoverContent className='w-(--anchor-width) p-0'>
        <Command shouldFilter={!loadPage}>
          <CommandInput
            placeholder={searchPlaceholder ?? t('common.search')}
            value={loadPage ? search : undefined}
            onValueChange={loadPage ? setSearch : undefined}
          />
          <CommandList id={listboxId}>
            {!pending && !page.isError && (
              <CommandEmpty>{emptyMessage ?? t('common.noResults')}</CommandEmpty>
            )}
            <CommandGroup>
              {clearable && value && (
                <CommandItem
                  value='__clear'
                  onSelect={() => {
                    onValueChange('');
                    setChosen(undefined);
                    setOpen(false);
                  }}
                >
                  {t('common.clear')}
                </CommandItem>
              )}
              {!pending &&
                visibleOptions.map((opt) => (
                  <CommandItem
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                    keywords={[opt.label]}
                    onSelect={() => {
                      setChosen(opt);
                      onValueChange(opt.value);
                      setOpen(false);
                    }}
                  >
                    <Icons.check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === opt.value ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    {opt.label}
                  </CommandItem>
                ))}
            </CommandGroup>
          </CommandList>
        </Command>
        {pending && (
          <p role='status' className='px-3 py-2 text-sm text-muted-foreground'>
            {t('common.loading')}
          </p>
        )}
        {page.isError && !pending && (
          <div className='space-y-2 px-3 py-2 text-sm'>
            <p role='alert' className='text-destructive'>
              {page.error.message}
            </p>
            <Button type='button' size='sm' variant='outline' onClick={() => void page.refetch()}>
              {t('common.tryAgain')}
            </Button>
          </div>
        )}
        {page.data && !pending && page.data.lastPage > 1 && (
          <div className='flex items-center justify-between gap-2 border-t px-2 py-1'>
            <Button
              type='button'
              size='icon-sm'
              variant='ghost'
              aria-label={t('common.previous')}
              disabled={request.page <= 1}
              onClick={() => setRequest({ ...request, page: request.page - 1 })}
            >
              <Icons.chevronLeft />
            </Button>
            <span className='text-xs tabular-nums text-muted-foreground'>
              {request.page} / {page.data.lastPage}
            </span>
            <Button
              type='button'
              size='icon-sm'
              variant='ghost'
              aria-label={t('common.next')}
              disabled={request.page >= page.data.lastPage}
              onClick={() => setRequest({ ...request, page: request.page + 1 })}
            >
              <Icons.chevronRight />
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
