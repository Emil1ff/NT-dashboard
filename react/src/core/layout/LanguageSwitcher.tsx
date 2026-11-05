'use client';

import { useTransition } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import flagAzUrl from '@shared/assets/images/flag-az.svg';
import flagRuUrl from '@shared/assets/images/flag-ru.svg';
import flagUsUrl from '@shared/assets/images/flag-us.svg';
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

const localeFlags: Record<Locale, string> = {
  az: flagAzUrl,
  en: flagUsUrl,
  ru: flagRuUrl
};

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
            className='h-8 gap-1.5 rounded-lg px-1.5 transition-[background-color,color] duration-200 motion-reduce:transition-none'
            disabled={isPending}
            aria-label={`${t('common.language')}: ${localeLabels[locale]}`}
          />
        }
      >
        <Image
          src={localeFlags[locale]}
          alt=''
          width={24}
          height={16}
          className='h-4 w-6 rounded-[2px] object-cover'
        />
        <Icons.chevronDown className='text-muted-foreground size-3.5' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-40'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('common.language')}</DropdownMenuLabel>
          {LOCALES.map((item) => (
            <DropdownMenuItem key={item} onClick={() => changeLocale(item)}>
              <Image
                src={localeFlags[item]}
                alt=''
                width={24}
                height={16}
                className='h-4 w-6 rounded-[2px] object-cover'
              />
              <span>{localeLabels[item]}</span>
              {item === locale ? <Icons.check className='ml-auto' /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
