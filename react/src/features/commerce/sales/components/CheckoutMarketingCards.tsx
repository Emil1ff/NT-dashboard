'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency } from '@core/i18n/i18n';
import { lookupCheckoutCard } from '@services/api/sales/salesApi';
import type { SaleCardQuote, SaleMarketingCard, SaleMode } from '@services/api/sales/salesTypes';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import { Switch } from '@shared/components/ui/Switch';
import { CheckoutSearchInput } from './CheckoutTouchKeys';

export function CheckoutMarketingCards({
  mode,
  cards,
  quote,
  quoteLoading,
  quoteError,
  canScan,
  canCollectBonus,
  onChange,
  disabled
}: {
  mode: SaleMode;
  cards: SaleMarketingCard[];
  quote?: SaleCardQuote;
  quoteLoading: boolean;
  quoteError?: string;
  canScan: boolean;
  canCollectBonus: boolean;
  onChange: (cards: SaleMarketingCard[]) => void;
  disabled: boolean;
}) {
  const { t, locale } = useI18n();
  const [barcode, setBarcode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  async function scan(value: string) {
    if (!canScan || disabled || lookingUp) return;
    const controller = new AbortController();
    request.current = controller;
    setLookupError('');
    setLookingUp(true);
    try {
      const card = await lookupCheckoutCard(mode, value.trim(), controller.signal);
      if (controller.signal.aborted) return;
      if (!card) throw new Error(t('sales.checkout.cardNotFound'));
      if (cards.some(({ id }) => id === card.id))
        throw new Error(t('sales.checkout.cardAlreadyAdded'));
      onChange([...cards, card]);
      setBarcode('');
    } catch (error) {
      if (!controller.signal.aborted)
        setLookupError(error instanceof Error ? error.message : String(error));
    } finally {
      if (!controller.signal.aborted) setLookingUp(false);
    }
  }

  return (
    <div className='space-y-3 rounded-lg border p-3'>
      {canScan && (
        <CheckoutSearchInput
          value={barcode}
          onChange={setBarcode}
          onSearch={(value) => void scan(value)}
          placeholder={t('sales.checkout.marketingBarcode')}
          searchLabel={t('sales.checkout.addMarketingCard')}
          searching={lookingUp}
          disabled={disabled || cards.some((card) => !card.useForPayment)}
        />
      )}
      {lookupError && (
        <p role='alert' className='text-sm text-destructive'>
          {lookupError}
        </p>
      )}
      {cards.map((card) => {
        const details = quote?.cards.find(({ id }) => id === card.id);
        const applied = details?.applied;
        const label = details?.name ?? t(`sales.checkout.${card.type}`);
        return (
          <div key={card.id} className='space-y-2 rounded-lg border bg-muted/20 p-3'>
            <div className='flex items-center justify-between gap-3'>
              <div className='min-w-0 space-y-1'>
                <p className='truncate text-sm font-medium'>{label}</p>
                {details?.barcode && (
                  <p className='text-xs text-muted-foreground'>{details.barcode}</p>
                )}
                {canScan && details?.balance !== undefined && (
                  <p className='text-xs text-muted-foreground'>
                    {t('sales.checkout.marketingCardBalance')} ·{' '}
                    {formatCurrency(locale, details.balance)}
                  </p>
                )}
              </div>
              {applied !== undefined && (
                <span className='text-sm font-medium tabular-nums'>
                  {formatCurrency(locale, applied)}
                </span>
              )}
              <Button
                type='button'
                variant='outline'
                size='icon'
                disabled={disabled || lookingUp}
                aria-label={t('sales.checkout.removeMarketingCard')}
                onClick={() => onChange(cards.filter(({ id }) => id !== card.id))}
              >
                <Icons.trash aria-hidden='true' />
              </Button>
            </div>
            {card.type === 'customer_card' && cards.length === 1 && canCollectBonus && (
              <label className='flex min-h-9 items-center justify-between gap-2 text-sm'>
                {t('sales.checkout.collectBonus')}
                <Switch
                  checked={!card.useForPayment}
                  disabled={disabled || lookingUp}
                  onCheckedChange={(collect) => onChange([{ ...card, useForPayment: !collect }])}
                />
              </label>
            )}
          </div>
        );
      })}
      {quoteLoading && (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('common.loading')}
        </p>
      )}
      {quoteError && (
        <p role='alert' className='text-sm text-destructive'>
          {quoteError}
        </p>
      )}
    </div>
  );
}
