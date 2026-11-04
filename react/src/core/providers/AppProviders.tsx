'use client';

import type { ReactNode } from 'react';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { CursorGlow } from '@shared/components/CursorGlow';
import { ActiveThemeProvider } from '@shared/components/themes/ActiveTheme';
import ThemeProvider from '@shared/components/themes/ThemeProvider';
import { ThemeColorMeta } from '@shared/components/themes/ThemeColorMeta';
import { StoreProvider } from '@core/store/provider';
import { I18nProvider } from '@core/i18n/I18nProvider';
import type { UserProfile } from '@services/api/auth/authTypes';
import type { Locale } from '@core/i18n/i18n';

interface AppProvidersProps {
  activeTheme: string;
  initialLocale: Locale;
  initialUser: UserProfile | null;
  children: ReactNode;
}

export function AppProviders({
  activeTheme,
  initialLocale,
  initialUser,
  children
}: AppProvidersProps) {
  return (
    <I18nProvider initialLocale={initialLocale}>
      <NuqsAdapter>
        <ThemeProvider
          attribute='class'
          defaultTheme='system'
          enableSystem
          disableTransitionOnChange
          enableColorScheme
        >
          <ThemeColorMeta />
          <ActiveThemeProvider initialTheme={activeTheme}>
            <StoreProvider initialUser={initialUser}>
              <CursorGlow />
              {children}
            </StoreProvider>
          </ActiveThemeProvider>
        </ThemeProvider>
      </NuqsAdapter>
    </I18nProvider>
  );
}
