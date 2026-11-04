'use client';

import { usePathname } from 'next/navigation';
import { findNavigationEntry, findTabbedNavigation } from '@core/config/navConfig';
import { useNavigationLayoutPreference } from '@shared/lib/navigationLayoutPreference';

type BreadcrumbItem = {
  title: string;
  link: string;
};

export function useBreadcrumbs() {
  const pathname = usePathname();
  const navigationLayout = useNavigationLayoutPreference();

  const activeModule = findTabbedNavigation(pathname);
  if (activeModule && navigationLayout === 'tabs') {
    return [
      { title: 'Dashboard', link: '/dashboard' },
      { title: activeModule.title, link: activeModule.url }
    ];
  }

  const navigationEntry = findNavigationEntry(pathname);
  if (navigationEntry) {
    const entries: BreadcrumbItem[] = [{ title: 'Dashboard', link: '/dashboard' }];

    if (navigationEntry.item.title === 'Dashboard') return entries;

    if (navigationEntry.parentTitle) {
      const parentEntry = findNavigationEntry(
        pathname.split('/').slice(0, -1).join('/') || '/dashboard'
      );
      entries.push({
        title: navigationEntry.parentTitle,
        link: parentEntry?.item.url ?? '/dashboard'
      });
    }

    entries.push({ title: navigationEntry.item.title, link: navigationEntry.item.url });
    return entries;
  }

  // If no exact match, fall back to generating breadcrumbs from the path.
  const segments = pathname.split('/').filter(Boolean);
  return segments.map((segment, index) => {
    const path = `/${segments.slice(0, index + 1).join('/')}`;
    const entry = findNavigationEntry(path);
    return {
      title: entry?.item.title ?? segment.charAt(0).toUpperCase() + segment.slice(1),
      link: path
    };
  });
}
