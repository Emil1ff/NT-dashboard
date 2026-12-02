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
    const isStructuralGroup = item.url === '#';
    const key = navigationKeyForPath(item.url);
    const allowed = key ? canNavigate(key) : false;

    // A structural group has no destination of its own. Keeping it after every
    // child was filtered leaves a dead, clickable-looking sidebar row.
    if (isStructuralGroup && children.length === 0) return [];
    if (!allowed && children.length === 0) return [];
    return [
      {
        ...item,
        url: !allowed && !isStructuralGroup ? (children[0]?.url ?? item.url) : item.url,
        items: children
      }
    ];
  });
}
