import type { TranslationKey } from '@core/i18n/i18n';
import type { InfobarContent } from '@shared/components/ui/Infobar';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function getUsersInfoContent(t: Translate): InfobarContent {
  return {
    title: t('user.info.title'),
    sections: [
      {
        title: t('user.info.initialRender.title'),
        description: t('user.info.initialRender.description'),
        links: []
      },
      {
        title: t('user.info.api.title'),
        description: t('user.info.api.description'),
        links: [
          {
            title: t('user.info.reduxDocs'),
            url: 'https://redux-toolkit.js.org/api/createAsyncThunk'
          }
        ]
      },
      {
        title: t('user.info.urlState.title'),
        description: t('user.info.urlState.description'),
        links: [
          {
            title: t('user.info.nuqsDocs'),
            url: 'https://nuqs.47ng.com'
          }
        ]
      },
      {
        title: t('user.info.workflow.title'),
        description: t('user.info.workflow.description'),
        links: []
      }
    ]
  };
}
