'use client';

import { useThemeConfig } from '@shared/components/themes/ActiveTheme';
import { Label } from '@shared/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';

import { Icons } from '../Icons';
import { Kbd } from '@shared/components/ui/Kbd';
import { THEMES } from './themeConfig';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

export function ThemeSelector() {
  const { activeTheme, setActiveTheme } = useThemeConfig();
  const { t } = useSharedI18n();
  const themes = THEMES.map((theme) => ({
    ...theme,
    label:
      theme.value === 'notebook'
        ? t('theme.notebook')
        : theme.value === 'light-green'
          ? t('theme.lightGreen')
          : theme.name
  }));

  return (
    <div className='flex items-center gap-2'>
      <Label htmlFor='theme-selector' className='sr-only'>
        {t('theme.select')}
      </Label>
      <Select
        items={themes.map((theme) => ({ value: theme.value, label: theme.label }))}
        value={activeTheme}
        onValueChange={(value) => {
          if (value !== null) setActiveTheme(value);
        }}
      >
        <SelectTrigger
          id='theme-selector'
          className='h-10 min-w-40 justify-start rounded-xl shadow-xs *:data-[slot=select-value]:w-20'
        >
          <span className='text-muted-foreground'>
            <Icons.palette aria-hidden='true' />
          </span>
          <SelectValue placeholder={t('theme.select')} />
          <Kbd className='hidden 2xl:inline-flex'>T T</Kbd>
        </SelectTrigger>
        <SelectContent align='end'>
          {themes.length > 0 && (
            <>
              <SelectGroup>
                <SelectLabel>{t('theme.list')}</SelectLabel>
                {themes.map((theme) => (
                  <SelectItem key={theme.name} value={theme.value}>
                    {theme.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
