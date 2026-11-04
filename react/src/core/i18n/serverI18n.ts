import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_COOKIE,
  translate,
  translatePlural,
  type PluralTranslationKey,
  type TranslationKey
} from '@core/i18n/i18n';

export async function getServerI18n() {
  const localeValue =
    typeof document === 'undefined'
      ? undefined
      : document.cookie
          .split('; ')
          .find((item) => item.startsWith(`${LOCALE_COOKIE}=`))
          ?.slice(LOCALE_COOKIE.length + 1);
  const locale = isLocale(localeValue) ? localeValue : DEFAULT_LOCALE;

  return {
    locale,
    t: (key: TranslationKey, values?: Record<string, string | number>) =>
      translate(locale, key, values),
    tp: (key: PluralTranslationKey, count: number, values?: Record<string, string | number>) =>
      translatePlural(locale, key, count, values)
  };
}
