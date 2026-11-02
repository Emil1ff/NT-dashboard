import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findNavigationEntry, findTabbedNavigation } from '@core/config/navConfig';
import { BusinessModulePage } from './BusinessModulePage';

interface BusinessModuleRouteProps {
  route: string;
}

export function getBusinessModuleMetadata(route: string): Metadata {
  const entry = findNavigationEntry(route);

  return {
    title: entry
      ? `Dashboard: ${findTabbedNavigation(route)?.title ?? entry.item.title}`
      : 'Dashboard'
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
