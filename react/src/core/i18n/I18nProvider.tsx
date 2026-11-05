'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import {
  LOCALE_COOKIE,
  hasLocaleMessages,
  loadLocaleMessages,
  localeTags,
  translate,
  translatePlural,
  translateNavigationLabel,
  type Locale,
  type PluralTranslationKey,
  type TranslationKey
} from './i18n';
import {
  SharedI18nProvider,
  type SharedPluralTranslationKey,
  type SharedTranslationKey
} from '@shared/components/i18n/SharedI18nProvider';

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey, values?: Record<string, string | number>) => string;
  tp: (
    key: PluralTranslationKey,
    count: number,
    values?: Record<string, string | number>
  ) => string;
  translateNavigation: (label: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  children: ReactNode;
  initialLocale: Locale;
}

export function I18nProvider({ children, initialLocale }: I18nProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [ready, setReady] = useState(() => hasLocaleMessages(initialLocale));

  useEffect(() => {
    let active = true;
    void loadLocaleMessages(initialLocale).then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, [initialLocale]);

  const setLocale = useCallback((nextLocale: Locale) => {
    void loadLocaleMessages(nextLocale).then(() => {
      setLocaleState(nextLocale);
      document.documentElement.lang = nextLocale;
      document.cookie = `${LOCALE_COOKIE}=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax`;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey, values?: Record<string, string | number>) =>
      translate(locale, key, values),
    [locale]
  );

  const tp = useCallback(
    (key: PluralTranslationKey, count: number, values?: Record<string, string | number>) =>
      translatePlural(locale, key, count, values),
    [locale]
  );

  const translateNavigation = useCallback(
    (label: string) => translateNavigationLabel(locale, label),
    [locale]
  );

  const value = useMemo(
    () => ({ locale, setLocale, t, tp, translateNavigation }),
    [locale, setLocale, t, tp, translateNavigation]
  );

  const sharedT = useCallback(
    (key: SharedTranslationKey, values?: Record<string, string | number>) =>
      translate(locale, key as TranslationKey, values),
    [locale]
  );
  const sharedTp = useCallback(
    (key: SharedPluralTranslationKey, count: number, values?: Record<string, string | number>) =>
      translatePlural(locale, key as PluralTranslationKey, count, values),
    [locale]
  );

  if (!ready) return null;

  return (
    <SharedI18nProvider locale={localeTags[locale]} t={sharedT} tp={sharedTp}>
      <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
    </SharedI18nProvider>
  );
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within I18nProvider');
  return context;
}
