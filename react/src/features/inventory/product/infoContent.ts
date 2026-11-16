import type { TranslationKey } from '@core/i18n/i18n';
import type { InfobarContent } from '@shared/components/ui/Infobar';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function getProductInfoContent(t: Translate): InfobarContent {
  return {
    title: t('product.info.title'),
    sections: [
      {
        title: t('product.info.overview.title'),
        description: t('product.info.overview.description'),
        links: [{ title: t('product.info.overview.link'), url: '#' }]
      },
      {
        title: t('product.info.adding.title'),
        description: t('product.info.adding.description'),
        links: [{ title: t('product.info.adding.link'), url: '#' }]
      },
      {
        title: t('product.info.editing.title'),
        description: t('product.info.editing.description'),
        links: [{ title: t('product.info.editing.link'), url: '#' }]
      },
      {
        title: t('product.info.deleting.title'),
        description: t('product.info.deleting.description'),
        links: [{ title: t('product.info.deleting.link'), url: '#' }]
      },
      {
        title: t('product.info.table.title'),
        description: t('product.info.table.description'),
        links: [
          { title: t('product.info.table.link'), url: '#' },
          { title: t('product.info.table.filterLink'), url: '#' }
        ]
      },
      {
        title: t('product.info.fields.title'),
        description: t('product.info.fields.description'),
        links: [{ title: t('product.info.fields.link'), url: '#' }]
      }
    ]
  };
}
