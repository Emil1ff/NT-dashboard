import type { TranslationKey } from '@core/i18n/i18n';
import type { InfobarContent } from '@shared/components/ui/Infobar';

type Translate = (key: TranslationKey) => string;

export function getReactQueryInfoContent(t: Translate): InfobarContent {
  return {
    title: t('reactQuery.info.title'),
    sections: [
      {
        title: t('reactQuery.info.prefetch.title'),
        description: t('reactQuery.info.prefetch.description'),
        links: [
          {
            title: t('reactQuery.info.prefetch.link'),
            url: 'https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr'
          }
        ]
      },
      {
        title: t('reactQuery.info.options.title'),
        description: t('reactQuery.info.options.description'),
        links: [
          {
            title: t('reactQuery.info.options.link'),
            url: 'https://tanstack.com/query/latest/docs/framework/react/reference/queryOptions'
          }
        ]
      },
      {
        title: t('reactQuery.info.suspense.title'),
        description: t('reactQuery.info.suspense.description'),
        links: []
      },
      {
        title: t('reactQuery.info.mutations.title'),
        description: t('reactQuery.info.mutations.description'),
        links: [
          {
            title: t('reactQuery.info.mutations.link'),
            url: 'https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates'
          }
        ]
      }
    ]
  };
}
