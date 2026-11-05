import azMessages from './locales/az.json';

export const LOCALES = ['az', 'en', 'ru'] as const;

export type Locale = (typeof LOCALES)[number];
export type TranslationKey = keyof typeof azMessages;
export type PluralTranslationKey =
  | 'chat.activeConversation'
  | 'customer.total'
  | 'notifications.newCount'
  | 'table.selected';

export const DEFAULT_LOCALE: Locale = 'az';
export const LOCALE_COOKIE = 'locale';

export const localeTags: Record<Locale, string> = {
  az: 'az-AZ',
  en: 'en-US',
  ru: 'ru-RU'
};

export const localeLabels: Record<Locale, string> = {
  az: 'Azərbaycan',
  en: 'English',
  ru: 'Русский'
};

type Dictionary = Record<TranslationKey, string>;

const dictionaries: Partial<Record<Locale, Dictionary>> = { az: azMessages };

const dictionaryLoaders: Record<Exclude<Locale, 'az'>, () => Promise<Dictionary>> = {
  en: () => import('./locales/en.json').then(({ default: messages }) => messages as Dictionary),
  ru: () => import('./locales/ru.json').then(({ default: messages }) => messages as Dictionary)
};

export function hasLocaleMessages(locale: Locale): boolean {
  return Boolean(dictionaries[locale]);
}

export async function loadLocaleMessages(locale: Locale): Promise<void> {
  if (dictionaries[locale] || locale === 'az') return;
  dictionaries[locale] = await dictionaryLoaders[locale]();
}

function dictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.az!;
}

export function isLocale(value: string | undefined): value is Locale {
  return LOCALES.includes(value as Locale);
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  values?: Record<string, string | number>
): string {
  const template = dictionary(locale)[key];
  if (!values) return template;

  return Object.entries(values).reduce(
    (result, [name, value]) => result.replaceAll(`{${name}}`, String(value)),
    template
  );
}

export function translatePlural(
  locale: Locale,
  key: PluralTranslationKey,
  count: number,
  values?: Record<string, string | number>
): string {
  const category = new Intl.PluralRules(localeTags[locale]).select(count);
  const categoryKey = `${key}.${category}` as TranslationKey;
  const fallbackKey = `${key}.other` as TranslationKey;
  const messages = dictionary(locale);
  const template = messages[categoryKey] ?? messages[fallbackKey];

  return Object.entries({ count, ...values }).reduce(
    (result, [name, value]) => result.replaceAll(`{${name}}`, String(value)),
    template
  );
}

export function translateNavigationLabel(locale: Locale, label: string): string {
  const key = `navigation.${label}` as TranslationKey;
  return dictionary(locale)[key] ?? label;
}

const numberSeparators: Record<Locale, { decimal: string; group: string }> = {
  az: { decimal: ',', group: '.' },
  en: { decimal: '.', group: ',' },
  ru: { decimal: ',', group: '\u00a0' }
};

export function formatNumber(locale: Locale, value: number, fractionDigits = 0): string {
  const { decimal, group } = numberSeparators[locale];
  const sign = value < 0 ? '-' : '';
  const [integer, fraction] = Math.abs(value).toFixed(fractionDigits).split('.');
  const groupedInteger = integer.replace(/\B(?=(\d{3})+(?!\d))/g, group);

  return `${sign}${groupedInteger}${fraction ? `${decimal}${fraction}` : ''}`;
}

export function formatCurrency(locale: Locale, value: number): string {
  const formattedValue = formatNumber(locale, value, 2);
  return locale === 'en' ? `AZN ${formattedValue}` : `${formattedValue}\u00a0₼`;
}

export function formatPercentage(locale: Locale, value: number): string {
  return new Intl.NumberFormat(localeTags[locale], {
    style: 'percent',
    maximumFractionDigits: 2
  }).format(value / 100);
}
