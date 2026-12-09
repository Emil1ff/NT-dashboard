'use client';

import { usePathname } from 'next/navigation';
import { navigationKeysForPath } from '@core/access/accessConfig';
import { findNavigationEntry } from '@core/config/navConfig';

type BreadcrumbItem = {
  title: string;
  link: string;
};

export function useBreadcrumbs() {
  const currentPathname = usePathname();
  const dashboardIndex = currentPathname.indexOf('/dashboard');
  const pathname = dashboardIndex >= 0 ? currentPathname.slice(dashboardIndex) : currentPathname;

  const navigationEntry = findNavigationEntry(pathname);
  if (navigationEntry) {
    const entries: BreadcrumbItem[] = [{ title: 'Dashboard', link: '/dashboard' }];

    if (navigationEntry.item.title === 'Dashboard') return entries;

    if (navigationEntry.parentTitle && navigationEntry.parentTitle !== navigationEntry.item.title) {
      entries.push({
        title: navigationEntry.parentTitle,
        link: navigationEntry.parentUrl ?? '/dashboard'
      });
    }

    entries.push({ title: navigationEntry.item.title, link: navigationEntry.item.url });
    return entries;
  }

  if (navigationKeysForPath(pathname).length === 0) return [];

  // If no exact match, fall back to generating breadcrumbs from the path.
  const segments = pathname.split('/').filter(Boolean);
  return segments.reduce<BreadcrumbItem[]>((items, segment, index) => {
    const path = `/${segments.slice(0, index + 1).join('/')}`;
    const entry = findNavigationEntry(path);
    const title = entry?.item.title ?? segment.charAt(0).toUpperCase() + segment.slice(1);
    if (items.at(-1)?.title !== title) items.push({ title, link: path });
    return items;
  }, []);
}
