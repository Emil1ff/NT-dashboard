import { useRef, useState } from 'react';
import { IconKeyboard } from '@tabler/icons-react';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@shared/components/ui/Popover';

const letters = {
  az: 'ABCÇDEƏFGĞHXIİJKQLMNOÖPRSŞTUÜVYZ',
  en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  ru: 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'
};

export function TouchSearchKeys({
  value,
  onChange,
  onSearch,
  disabled
}: {
  value: string;
  onChange: (value: string) => void;
  onSearch?: () => void;
  disabled?: boolean;
}) {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button type='button' variant='outline' className='h-11 px-3' disabled={disabled} />
        }
        aria-label={t('sales.checkout.keyboard')}
      >
        <IconKeyboard />
      </PopoverTrigger>
      <PopoverContent align='end' className='w-[min(25rem,calc(100vw-2rem))] p-3'>
        <div className='grid grid-cols-7 gap-1'>
          {[...letters[locale], ...'1234567890-./'].map((key) => (
            <Button
              key={key}
              type='button'
              variant='outline'
              className='h-11 px-0'
              disabled={value.length >= 120}
              onClick={() => onChange(value + key)}
            >
              {key}
            </Button>
          ))}
        </div>
        <div className='grid grid-cols-3 gap-1'>
          <Button
            type='button'
            variant='outline'
            className='h-11'
            onClick={() => onChange(value + ' ')}
          >
            {t('sales.checkout.space')}
          </Button>
          <Button
            type='button'
            variant='outline'
            className='h-11'
            aria-label={t('sales.checkout.backspace')}
            onClick={() => onChange(value.slice(0, -1))}
          >
            ⌫
          </Button>
          <Button type='button' variant='outline' className='h-11' onClick={() => onChange('')}>
            {t('sales.checkout.clear')}
          </Button>
        </div>
        {onSearch ? (
          <Button
            type='button'
            className='h-11'
            onClick={() => {
              setOpen(false);
              onSearch();
            }}
          >
            {t('sales.checkout.search')}
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export function TouchKeypad({
  value,
  onChange,
  disabled,
  decimals = 2
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  decimals?: number;
}) {
  const { t } = useI18n();
  const lastInput = useRef<string | null>(null);

  function update(key: string) {
    const current = value === lastInput.current ? value : '';
    let next: string;
    if (key === 'clear') next = '';
    else if (key === 'backspace') next = value.slice(0, -1);
    else if (key === '.') next = current.includes('.') ? current : `${current || '0'}.`;
    else next = (current === '0' ? '' : current) + key;
    const [whole, fraction = ''] = next.split('.');
    if (fraction.length > decimals || whole.length > 8) return;
    lastInput.current = next;
    onChange(next);
  }

  return (
    <div className='grid grid-cols-3 gap-1.5' role='group' aria-label={t('sales.checkout.keypad')}>
      {[...'123456789.0', 'backspace', 'clear'].map((key) => (
        <Button
          key={key}
          type='button'
          variant='outline'
          className={key === 'clear' ? 'col-span-3 h-11' : 'h-11 text-base tabular-nums'}
          aria-label={key === 'backspace' ? t('sales.checkout.backspace') : undefined}
          disabled={disabled}
          onClick={() => update(key)}
        >
          {key === 'clear' ? t('sales.checkout.clear') : key === 'backspace' ? '⌫' : key}
        </Button>
      ))}
    </div>
  );
}
