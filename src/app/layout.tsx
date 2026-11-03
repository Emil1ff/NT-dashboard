import { getCurrentUser } from '@services/api/auth/authApi';
import { AppProviders } from '@core/providers/AppProviders';
import { Toaster } from '@shared/components/ui/Sonner';
import { fontVariables } from '@shared/components/themes/fontConfig';
import { DEFAULT_THEME, THEMES } from '@shared/components/themes/themeConfig';
import { cn } from '@shared/lib/utils';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from '@core/i18n/i18n';
import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import NextTopLoader from 'nextjs-toploader';
import '@shared/styles/globals.css';

const META_THEME_COLORS = {
  light: '#ffffff',
  dark: '#09090b'
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  title: {
    default: 'MIB POS',
    template: '%s | MIB POS'
  },
  description: 'MIB POS',
  openGraph: {
    title: 'MIB POS',
    description: 'MIB POS',
    siteName: 'MIB POS',
    type: 'website',
    images: [{ url: '/logo.png', width: 1200, height: 543, alt: 'MIB POS' }]
  },
  twitter: {
    card: 'summary',
    title: 'MIB POS',
    description: 'MIB POS',
    images: ['/logo.png']
  }
};

export const viewport: Viewport = {
  themeColor: META_THEME_COLORS.light
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initialUser = await getCurrentUser().catch(() => null);
  const cookieStore = await cookies();
  const activeThemeValue = cookieStore.get('active_theme')?.value;
  const localeValue = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(localeValue) ? localeValue : DEFAULT_LOCALE;
  const isValidTheme = THEMES.some((t) => t.value === activeThemeValue);
  const themeToApply = isValidTheme ? activeThemeValue! : DEFAULT_THEME;

  return (
    <html lang={locale} suppressHydrationWarning data-theme={themeToApply}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                // Set meta theme color
                if (localStorage.theme === 'dark' || ((!('theme' in localStorage) || localStorage.theme === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '${META_THEME_COLORS.dark}')
                }
              } catch (_) {}
            `
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={cn(
          'bg-background overflow-x-hidden overscroll-none font-sans antialiased',
          fontVariables
        )}
      >
        <NextTopLoader color='var(--primary)' showSpinner={false} />
        <AppProviders activeTheme={themeToApply} initialLocale={locale} initialUser={initialUser}>
          <Toaster />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
