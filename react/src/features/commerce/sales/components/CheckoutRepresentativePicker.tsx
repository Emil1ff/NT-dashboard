'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import { getCheckoutRepresentatives } from '@services/api/sales/salesApi';
import type { SaleMode, SaleOption } from '@services/api/sales/salesTypes';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger
} from '@shared/components/ui/Popover';
import { CheckoutSearchInput } from './CheckoutTouchKeys';

export function CheckoutRepresentativePicker({
  mode,
  value,
  disabled,
  onChange
}: {
  mode: SaleMode;
  value?: number;
  disabled: boolean;
  onChange: (id?: number) => void;
}) {
  const { t } = useI18n();
  const { access } = useAccess();
  const actor = useAppSelector(selectCurrentUser)?.id;
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<SaleOption>();
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const options = useQuery({
    queryKey: ['checkout-representatives', actor, access.branch_id, mode, search, page],
    queryFn: ({ signal }) => getCheckoutRepresentatives(mode, search, page, signal),
    enabled: open && !disabled,
    retry: false
  });
  const visibleSelection =
    selected?.id === value ? selected : options.data?.items.find(({ id }) => id === value);
  const currentLabel = value
    ? (visibleSelection?.name ?? `#${value}`)
    : t('sales.checkout.noRepresentative');

  function choose(row?: SaleOption) {
    setSelected(row);
    onChange(row?.id);
    setOpen(false);
  }

  return (
    <Popover open={open && !disabled} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant='outline'
            disabled={disabled}
            className='min-h-11 w-full justify-between'
          />
        }
      >
        <span>{t('sales.checkout.representative')}</span>
        <span className='ml-2 truncate text-muted-foreground'>{currentLabel}</span>
        <Icons.chevronDown aria-hidden='true' />
      </PopoverTrigger>
      <PopoverContent
        align='start'
        className='max-h-[55dvh] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto'
      >
        <PopoverHeader>
          <PopoverTitle>{t('sales.checkout.representative')}</PopoverTitle>
        </PopoverHeader>
        <CheckoutSearchInput
          value={draft}
          onChange={setDraft}
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchLabel={t('sales.checkout.representativeSearch')}
          placeholder={t('sales.checkout.representativeSearch')}
          searching={options.isFetching}
        />
        {value != null && (
          <Button variant='outline' onClick={() => choose()}>
            {t('sales.checkout.noRepresentative')}
          </Button>
        )}
        {options.isPending && (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('common.loading')}
          </p>
        )}
        {options.isError && (
          <p role='alert' className='text-sm text-destructive'>
            {options.error.message}
          </p>
        )}
        {options.data && (
          <>
            <div className='max-h-48 space-y-1 overflow-y-auto'>
              {options.data.items.map((item) => (
                <Button
                  key={item.id}
                  variant='ghost'
                  aria-pressed={item.id === value}
                  className='min-h-11 w-full justify-start'
                  onClick={() => choose(item)}
                >
                  {item.name}
                </Button>
              ))}
              {options.data.items.length === 0 && (
                <p className='text-sm text-muted-foreground'>
                  {t('management.salesRepresentatives.historyEmpty')}
                </p>
              )}
            </div>
            {options.data.lastPage > 1 && (
              <div className='flex items-center justify-between gap-2'>
                <Button
                  size='sm'
                  variant='outline'
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  {t('common.previous')}
                </Button>
                <span className='text-xs tabular-nums'>
                  {page} / {options.data.lastPage}
                </span>
                <Button
                  size='sm'
                  variant='outline'
                  disabled={page >= options.data.lastPage}
                  onClick={() => setPage(page + 1)}
                >
                  {t('common.next')}
                </Button>
              </div>
            )}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
