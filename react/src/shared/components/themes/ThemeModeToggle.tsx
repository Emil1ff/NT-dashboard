'use client';

import { Icons } from '@shared/components/Icons';
import { useTheme } from '@shared/components/themes/ThemeProvider';
import * as React from 'react';

import { Button } from '@shared/components/ui/Button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/Tooltip';
import { Kbd } from '@shared/components/ui/Kbd';
import { startThemeTransition } from '@shared/lib/themeTransition';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

export function ThemeModeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const { t } = useSharedI18n();

  const handleThemeToggle = React.useCallback(
    (e?: React.MouseEvent) => {
      const newMode = resolvedTheme === 'dark' ? 'light' : 'dark';
      // Circular reveal from the click point (falls back to center for the
      // keyboard shortcut, which passes no event).
      startThemeTransition(() => setTheme(newMode), e);
    },
    [resolvedTheme, setTheme]
  );

  // Cmd/Ctrl+Shift+D toggles the theme; kbar separately handles the 'D D' sequence
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'd' || !e.shiftKey || !(e.metaKey || e.ctrlKey)) return;
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      handleThemeToggle();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleThemeToggle]);

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='ghost'
            size='icon'
            className='group/toggle size-8 rounded-lg transition-[background-color,color] duration-200 motion-reduce:transition-none'
            onClick={handleThemeToggle}
            aria-label={t('theme.toggle')}
          />
        }
      >
        <Icons.brightness aria-hidden='true' />
        <span className='sr-only'>{t('theme.toggle')}</span>
      </TooltipTrigger>
      <TooltipContent>
        {t('theme.toggle')} <Kbd>⌘⇧D</Kbd> <Kbd>D D</Kbd>
      </TooltipContent>
    </Tooltip>
  );
}
