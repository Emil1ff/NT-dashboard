import { useRef, useState } from 'react';
import { IconKeyboard } from '@tabler/icons-react';
import { useI18n } from '@core/i18n/I18nProvider';
import { LOCALES, type Locale } from '@core/i18n/i18n';
import { Button } from '@shared/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@shared/components/ui/Popover';

const keyboardRows = {
  az: {
    lower: ['1234567890-=', 'qüertyuiopöğ\\', 'asdfghjklıə', 'zxcvbnmçş.'],
    upper: ['!"№;%:?*()_+', 'QÜERTYUİOPÖĞ/', 'ASDFGHJKLIƏ', 'ZXCVBNMÇŞ,']
  },
  en: {
    lower: ['1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'],
    upper: ['!@#$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', 'ZXCVBNM<>?']
  },
  ru: {
    lower: ['ё1234567890-=', 'йцукенгшщзхъ\\', 'фывапролджэ', 'ячсмитьбю.'],
    upper: ['Ё!"№;%:?*()_+', 'ЙЦУКЕНГШЩЗХЪ/', 'ФЫВАПРОЛДЖЭ', 'ЯЧСМИТЬБЮ,']
  }
};

export function TouchSearchKeys({
  value,
  onChange,
  onSearch,
  searchLabel,
  disabled
}: {
  value: string;
  onChange: (value: string) => void;
  onSearch?: () => void;
  searchLabel?: string;
  disabled?: boolean;
}) {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [preferredLayout, setPreferredLayout] = useState<Locale | null>(null);
  const [shifted, setShifted] = useState(false);
  const layout = preferredLayout ?? locale;
  const rows = keyboardRows[layout][shifted ? 'upper' : 'lower'];

  function insert(key: string) {
    if (value.length < 120) onChange(value + key);
    setShifted(false);
  }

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
      <PopoverContent
        align='end'
        className='max-h-(--available-height) w-[min(46rem,calc(100vw-1.5rem))] max-w-(--available-width) gap-1.5 overflow-y-auto p-2 sm:p-3'
      >
        <div className='grid gap-1' role='group' aria-label={t('sales.checkout.keyboard')}>
          {rows.map((row, rowIndex) => (
            <div
              key={rowIndex}
              className='flex gap-1 [&:nth-child(3)]:px-[3%] [&:nth-child(4)]:px-[5%]'
            >
              {rowIndex === 3 ? (
                <Button
                  type='button'
                  variant={shifted ? 'default' : 'secondary'}
                  className='h-11 min-w-9 flex-[1.35] px-1 text-lg sm:h-12'
                  aria-label='Shift'
                  aria-pressed={shifted}
                  onClick={() => setShifted((active) => !active)}
                >
                  ⇧
                </Button>
              ) : null}
              {[...row].map((key, column) => (
                <Button
                  key={column}
                  type='button'
                  variant='outline'
                  className='h-11 min-w-0 flex-1 px-0 text-base font-semibold sm:h-12 sm:text-lg'
                  disabled={value.length >= 120}
                  onClick={() => insert(key)}
                >
                  {key}
                </Button>
              ))}
              {rowIndex === 0 ? (
                <Button
                  type='button'
                  variant='secondary'
                  className='h-11 min-w-9 flex-[1.35] px-1 text-lg sm:h-12'
                  aria-label={t('sales.checkout.backspace')}
                  disabled={!value}
                  onClick={() => onChange(value.slice(0, -1))}
                >
                  ⌫
                </Button>
              ) : null}
            </div>
          ))}
        </div>
        <div className='flex flex-wrap gap-1'>
          <div className='flex gap-1' role='group' aria-label={t('common.language')}>
            {LOCALES.map((key) => (
              <Button
                key={key}
                type='button'
                variant={layout === key ? 'secondary' : 'ghost'}
                className='h-11 px-2'
                aria-pressed={layout === key}
                onClick={() => {
                  setPreferredLayout(key);
                  setShifted(false);
                }}
              >
                {key.toUpperCase()}
              </Button>
            ))}
          </div>
          <Button
            type='button'
            variant='outline'
            className='h-11 flex-1'
            onClick={() => insert(' ')}
          >
            {t('sales.checkout.space')}
          </Button>
          <Button type='button' variant='outline' className='h-11' onClick={() => onChange('')}>
            {t('sales.checkout.clear')}
          </Button>
          {onSearch ? (
            <Button
              type='button'
              className='h-11 grow sm:grow-0'
              onClick={() => {
                setOpen(false);
                onSearch();
              }}
            >
              <span aria-hidden='true'>↵</span>
              {searchLabel ?? t('sales.checkout.search')}
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function TouchKeypad({
  value,
  onChange,
  disabled,
  large = false,
  decimals = 2
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  large?: boolean;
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
          className={
            key === 'clear'
              ? 'col-span-3 h-11'
              : large
                ? 'h-12 text-xl font-semibold tabular-nums sm:h-14 sm:text-2xl'
                : 'h-11 text-base tabular-nums'
          }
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
