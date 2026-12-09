import type { SharedTranslationKey } from '@shared/components/i18n/SharedI18nProvider';

/**
 * Default theme that loads when no user preference is set
 * Change this value to set a different default theme
 */
export const DEFAULT_THEME = 'vercel';

type ThemeOption = {
  name: string;
  value: string;
  labelKey?: Extract<SharedTranslationKey, `theme.${string}`>;
};

export const THEMES: ThemeOption[] = [
  {
    name: 'Claude',
    value: 'claude'
  },
  {
    name: 'Discord',
    value: 'discord'
  },
  {
    name: 'Supabase',
    value: 'supabase'
  },
  {
    name: 'Vercel',
    value: 'vercel'
  },
  {
    name: 'Mono',
    value: 'mono'
  },
  {
    name: 'Notebook',
    value: 'notebook',
    labelKey: 'theme.notebook'
  },
  {
    name: 'Light Green',
    value: 'light-green',
    labelKey: 'theme.lightGreen'
  },
  {
    name: 'Zen',
    value: 'zen'
  },
  {
    name: 'Astro Vista',
    value: 'astro-vista'
  },
  {
    name: 'WhatsApp',
    value: 'whatsapp'
  },
  {
    name: 'Caspian',
    value: 'caspian',
    labelKey: 'theme.caspian'
  },
  {
    name: 'GitHub',
    value: 'github'
  },
  {
    name: 'Copper',
    value: 'copper',
    labelKey: 'theme.copper'
  },
  {
    name: 'Graphite',
    value: 'graphite',
    labelKey: 'theme.graphite'
  },
  {
    name: 'Notion',
    value: 'notion'
  }
];

export function resolveThemePreference(value: string | null | undefined): string | undefined {
  if (value === 'blueberry') return 'github';
  if (value === 'cherry') return 'notion';
  return THEMES.find((theme) => theme.value === value)?.value;
}
