'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect, useSyncExternalStore } from 'react';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, translate, type Locale } from '@core/i18n/i18n';

function subscribeToLocale(): () => void {
  return () => {};
}

function getClientLocale(): Locale {
  const cookieLocale = document.cookie
    .split('; ')
    .find((item) => item.startsWith(`${LOCALE_COOKIE}=`))
    ?.split('=')[1];

  return isLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;
}

// global-error replaces the root layout when it errors, so globals.css is not
// loaded here — styles must be inline and self-contained.
export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useSyncExternalStore(subscribeToLocale, getClientLocale, () => DEFAULT_LOCALE);

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang={locale}>
      <body
        style={{
          margin: 0,
          display: 'flex',
          minHeight: '100vh',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif'
        }}
      >
        <div style={{ textAlign: 'center', padding: '1rem' }}>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
            {translate(locale, 'error.global.title')}
          </h1>
          <p style={{ color: '#6b7280', marginBottom: '1.25rem' }}>
            {translate(locale, 'error.global.description')}
          </p>
          <button
            onClick={() => reset()}
            style={{
              padding: '0.5rem 1.25rem',
              borderRadius: '0.5rem',
              border: '1px solid #d1d5db',
              background: 'transparent',
              font: 'inherit',
              cursor: 'pointer'
            }}
          >
            {translate(locale, 'common.tryAgain')}
          </button>
        </div>
      </body>
    </html>
  );
}
