import { useId, useRef, useState, type RefObject } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { LOCALES, type Locale } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { Popover, PopoverContent } from '@shared/components/ui/Popover';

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

function getCashierContent() {
  return document.getElementById('main-content');
}

export function CheckoutSearchInput({
  value,
  onChange,
  onSearch,
  searchLabel,
  placeholder,
  id,
  required,
  inputRef,
  disabled,
  searching = false
}: {
  value: string;
  onChange: (value: string) => void;
  onSearch?: (value: string) => void;
  searchLabel: string;
  placeholder: string;
  id?: string;
  required?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  disabled?: boolean;
  searching?: boolean;
}) {
  const { locale, t } = useI18n();
  const keyboardId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [preferredLayout, setPreferredLayout] = useState<Locale | null>(null);
  const [shifted, setShifted] = useState(false);
  const layout = preferredLayout ?? locale;
  const rows = keyboardRows[layout][shifted ? 'upper' : 'lower'];

  function insert(key: string) {
    if (value.length < 120) onChange(value + key);
    setShifted(false);
  }

  function search() {
    if (disabled || searching) return;
    if (onSearch && !value.trim()) {
      setOpen(true);
      return;
    }
    setOpen(false);
    onSearch?.(value);
  }

  // page-convention: interaction-form for catalog search.
  return (
    <Popover
      open={open && !disabled}
      onOpenChange={(next, details) => {
        const target = details.event.target;
        if (
          details.reason === 'outside-press' &&
          target instanceof Node &&
          formRef.current?.contains(target)
        )
          return;
        setOpen(next);
      }}
    >
      <form
        ref={formRef}
        className='flex min-w-0 gap-2'
        onSubmit={(event) => {
          event.preventDefault();
          search();
        }}
      >
        <div className='relative min-w-0 flex-1'>
          {onSearch && (
            <Icons.search
              aria-hidden='true'
              className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
            />
          )}
          <Input
            id={id}
            ref={inputRef}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onClick={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' && !open) {
                event.preventDefault();
                setOpen(true);
              }
            }}
            inputMode='none'
            className={onSearch ? 'h-11 pl-9' : 'h-11'}
            aria-required={required}
            placeholder={placeholder}
            aria-label={placeholder}
            aria-controls={open ? keyboardId : undefined}
            maxLength={120}
            disabled={disabled}
          />
        </div>
        {onSearch && (
          <Button
            type='submit'
            variant='outline'
            className='h-11 px-3'
            aria-label={searchLabel}
            aria-controls={open ? keyboardId : undefined}
            aria-expanded={open && !disabled}
            disabled={disabled || searching}
          >
            <Icons.search />
          </Button>
        )}
      </form>
      <PopoverContent
        id={keyboardId}
        anchor={getCashierContent}
        positionMethod='fixed'
        side='top'
        sideOffset={({ anchor }) => -anchor.height}
        align='start'
        collisionAvoidance={{ side: 'none', align: 'none' }}
        initialFocus={false}
        finalFocus={false}
        aria-label={t('sales.checkout.keyboard')}
        className='max-h-[min(16rem,42dvh)] w-(--anchor-width) gap-1.5 overflow-y-auto overscroll-contain rounded-t-xl rounded-b-none border-t p-2 shadow-lg ring-0 sm:px-3 data-open:zoom-in-100 data-open:slide-in-from-bottom-2 data-closed:zoom-out-100 data-closed:slide-out-to-bottom-2 motion-reduce:animate-none'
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
                  className='h-10 min-w-9 flex-[1.35] px-1 text-lg sm:h-11'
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
                  className='h-10 min-w-0 flex-1 px-0 text-base font-semibold sm:h-11 sm:text-lg'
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
                  className='h-10 min-w-9 flex-[1.35] px-1 text-lg sm:h-11'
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
        <div className='flex gap-1'>
          <div className='flex gap-1' role='group' aria-label={t('common.language')}>
            {LOCALES.map((key) => (
              <Button
                key={key}
                type='button'
                variant={layout === key ? 'secondary' : 'ghost'}
                className='h-10 px-1.5 sm:px-2'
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
            className='h-10 min-w-0 flex-1 px-1'
            onClick={() => insert(' ')}
          >
            {t('sales.checkout.space')}
          </Button>
          <Button
            type='button'
            variant='outline'
            className='h-10 px-2'
            onClick={() => onChange('')}
          >
            {t('sales.checkout.clear')}
          </Button>
          <Button
            type='button'
            className='h-10 w-10 px-0 sm:w-auto sm:px-3'
            aria-label={searchLabel}
            disabled={searching || (Boolean(onSearch) && !value.trim())}
            onClick={search}
          >
            <span aria-hidden='true' className='text-lg sm:text-sm'>
              ↵
            </span>
            <span aria-hidden='true' className='hidden sm:inline'>
              {searchLabel}
            </span>
          </Button>
          <Button
            type='button'
            variant='ghost'
            className='h-10 w-9 px-0 sm:w-10'
            aria-label={t('common.close')}
            onClick={() => setOpen(false)}
          >
            <Icons.chevronDown />
          </Button>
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
