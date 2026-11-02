'use client';

import type { ReactNode } from 'react';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { ActiveThemeProvider } from '@shared/components/themes/ActiveTheme';
import ThemeProvider from '@shared/components/themes/ThemeProvider';
import { StoreProvider } from '@core/store/provider';

interface AppProvidersProps {
  activeTheme: string;
  children: ReactNode;
}

export function AppProviders({ activeTheme, children }: AppProvidersProps) {
  return (
    <NuqsAdapter>
      <ThemeProvider
        attribute='class'
        defaultTheme='system'
        enableSystem
        disableTransitionOnChange
        enableColorScheme
      >
        <ActiveThemeProvider initialTheme={activeTheme}>
          <StoreProvider>{children}</StoreProvider>
        </ActiveThemeProvider>
      </ThemeProvider>
    </NuqsAdapter>
  );
}
