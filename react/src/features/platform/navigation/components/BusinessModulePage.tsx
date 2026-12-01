'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { LiveBusinessModulePage } from './LiveBusinessModulePage';

interface BusinessModulePageProps {
  route: string;
  title: string;
  section: string;
  description?: string;
  icon?: keyof typeof Icons;
}

export function BusinessModulePage({
  route,
  title,
  section: _section,
  description: _description,
  icon: _icon = 'page'
}: BusinessModulePageProps) {
  const { translateNavigation } = useI18n();
  const localizedTitle = translateNavigation(title);

  return <LiveBusinessModulePage route={route} title={localizedTitle} />;
}
