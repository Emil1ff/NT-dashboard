import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findNavigationEntry, findTabbedNavigation } from '@core/config/navConfig';
import { BusinessModulePage } from './BusinessModulePage';
import { getServerI18n } from '@core/i18n/serverI18n';
import { translateNavigationLabel } from '@core/i18n/i18n';

interface BusinessModuleRouteProps {
  route: string;
}

export async function getBusinessModuleMetadata(route: string): Promise<Metadata> {
  const entry = findNavigationEntry(route);
  const { locale, t } = await getServerI18n();
  const sourceTitle = findTabbedNavigation(route)?.title ?? entry?.item.title;

  return {
    title: sourceTitle
      ? t('metadata.dashboardTitle', {
          title: translateNavigationLabel(locale, sourceTitle)
        })
      : t('navigation.Dashboard')
  };
}

export function BusinessModuleRoute({ route }: BusinessModuleRouteProps) {
  const entry = findNavigationEntry(route);

  if (!entry) notFound();

  return (
    <BusinessModulePage
      title={entry.item.title}
      section={entry.parentTitle ?? entry.groupLabel}
      description={entry.item.description}
      icon={entry.item.icon}
    />
  );
}
