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

export function ThemeSelector() {
  const { activeTheme, setActiveTheme } = useThemeConfig();

  return (
    <div className='flex items-center gap-2'>
      <Label htmlFor='theme-selector' className='sr-only'>
        Theme
      </Label>
      <Select
        items={THEMES.map((theme) => ({ value: theme.value, label: theme.name }))}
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
          <SelectValue placeholder='Select a theme' />
          <Kbd className='hidden 2xl:inline-flex'>T T</Kbd>
        </SelectTrigger>
        <SelectContent align='end'>
          {THEMES.length > 0 && (
            <>
              <SelectGroup>
                <SelectLabel>themes</SelectLabel>
                {THEMES.map((theme) => (
                  <SelectItem key={theme.name} value={theme.value}>
                    {theme.name}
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
