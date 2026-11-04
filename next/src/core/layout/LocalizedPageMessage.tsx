'use client';

import { useI18n } from '@core/i18n/I18nProvider';

interface LocalizedPageMessageProps {
  kind: 'loading' | 'noAccess';
}

export function LocalizedPageMessage({ kind }: LocalizedPageMessageProps) {
  const { t } = useI18n();
  return t(kind === 'loading' ? 'common.loadingPage' : 'common.noAccess');
}
