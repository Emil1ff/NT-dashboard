'use client';

import type { NavItem, NavGroup } from '@shared/types/appTypes';
import { navigationKeyForPath } from '@core/access/accessConfig';
import { useAccess } from '@core/access/AccessProvider';

export function useFilteredNavItems(items: NavItem[]) {
  const { canNavigate } = useAccess();
  return filterItems(items, canNavigate);
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  const { canNavigate } = useAccess();
  return groups
    .map((group) => ({ ...group, items: filterItems(group.items, canNavigate) }))
    .filter((group) => group.items.length > 0);
}

function filterItems(
  items: NavItem[],
  canNavigate: ReturnType<typeof useAccess>['canNavigate']
): NavItem[] {
  return items.flatMap<NavItem>((item) => {
    const children: NavItem[] = item.items ? filterItems(item.items, canNavigate) : [];
    const key = navigationKeyForPath(item.url);
    const allowed = key ? canNavigate(key) : item.url === '#';

    if (!allowed && children.length === 0) return [];
    return [
      {
        ...item,
        url: !allowed && item.url !== '#' ? (children[0]?.url ?? item.url) : item.url,
        items: children
      }
    ];
  });
}
