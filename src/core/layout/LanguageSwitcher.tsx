'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { LOCALES, localeLabels, type Locale } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';

export function LanguageSwitcher() {
  const router = useRouter();
  const { locale, setLocale, t } = useI18n();
  const [isPending, startTransition] = useTransition();

  function changeLocale(nextLocale: Locale) {
    if (nextLocale === locale) return;
    setLocale(nextLocale);
    startTransition(() => router.refresh());
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant='ghost'
            size='sm'
            className='h-8 rounded-lg px-2 font-semibold tracking-wide transition-[background-color,color] duration-200 motion-reduce:transition-none'
            disabled={isPending}
            aria-label={t('common.language')}
          />
        }
      >
        <Icons.language data-icon='inline-start' aria-hidden='true' />
        <span className='uppercase'>{locale}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-40'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('common.language')}</DropdownMenuLabel>
          {LOCALES.map((item) => (
            <DropdownMenuItem key={item} onClick={() => changeLocale(item)}>
              <span className='w-5 uppercase'>{item}</span>
              <span>{localeLabels[item]}</span>
              {item === locale ? <Icons.check className='ml-auto' /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
