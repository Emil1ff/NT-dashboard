'use client';

import { useEffect } from 'react';
import { useTheme } from '@shared/components/themes/ThemeProvider';

export function ThemeColorMeta() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', resolvedTheme === 'dark' ? '#09090b' : '#ffffff');
  }, [resolvedTheme]);

  return null;
}
