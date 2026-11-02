'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navGroups } from '@core/config/navConfig';
import { UserNav } from '@core/layout/UserNav';
import { useFilteredNavGroups } from '@core/navigation/useNav';
import { Icons } from '@shared/components/Icons';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@shared/components/ui/Collapsible';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@shared/components/ui/Empty';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator
} from '@shared/components/ui/Sidebar';
import type { NavGroup } from '@shared/types/appTypes';
import { cn } from '@shared/lib/utils';
import { localeTags } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';

function isPathActive(pathname: string, url: string): boolean {
  return url !== '#' && (pathname === url || pathname.startsWith(`${url}/`));
}

function filterNavigation(groups: NavGroup[], query: string, locale: string): NavGroup[] {
  const normalizedQuery = query.trim().toLocaleLowerCase(locale);
  if (!normalizedQuery) return groups;

  return groups.flatMap((group) => {
    const items = group.items.flatMap((item) => {
      const parentMatches = item.title.toLocaleLowerCase(locale).includes(normalizedQuery);
      const matchingChildren = item.items?.filter((child) =>
        child.title.toLocaleLowerCase(locale).includes(normalizedQuery)
      );

      if (parentMatches) return [item];
      if (matchingChildren?.length) return [{ ...item, items: matchingChildren }];
      return [];
    });

    return items.length ? [{ ...group, items }] : [];
  });
}

export default function AppSidebar() {
  const pathname = usePathname();
  const { locale, t, translateNavigation } = useI18n();
  const accessibleGroups = useFilteredNavGroups(navGroups);
  const [query, setQuery] = useState('');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const localizedGroups = useMemo(
    () =>
      accessibleGroups.map((group) => ({
        ...group,
        label: translateNavigation(group.label),
        items: group.items.map((item) => ({
          ...item,
          title: translateNavigation(item.title),
          items: item.items?.map((child) => ({
            ...child,
            title: translateNavigation(child.title)
          }))
        }))
      })),
    [accessibleGroups, translateNavigation]
  );
  const filteredGroups = useMemo(
    () => filterNavigation(localizedGroups, query, localeTags[locale]),
    [locale, localizedGroups, query]
  );

  return (
    <Sidebar variant='inset' collapsible='icon'>
      <SidebarHeader className='gap-3'>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size='lg'
              tooltip='NT Dashboard'
              render={<Link href='/dashboard/overview' aria-label='NT Dashboard' />}
            >
              <span className='bg-primary text-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg'>
                <Icons.inventory />
              </span>
              <span className='flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]:hidden'>
                <span className='truncate font-semibold'>NT Dashboard</span>
                <span className='text-muted-foreground truncate text-xs'>
                  {t('app.adminPanel')}
                </span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <SidebarInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('nav.search')}
          aria-label={t('nav.searchLabel')}
          className='group-data-[collapsible=icon]:hidden'
        />
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        {filteredGroups.length === 0 ? (
          <Empty className='border-0 py-8 group-data-[collapsible=icon]:hidden'>
            <EmptyHeader>
              <EmptyMedia variant='icon'>
                <Icons.search />
              </EmptyMedia>
              <EmptyDescription>{t('nav.noResults')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          filteredGroups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon ? Icons[item.icon] : Icons.circle;
                  const hasChildren = item.url === '#' && Boolean(item.items?.length);
                  const sectionIsActive =
                    isPathActive(pathname, item.url) ||
                    Boolean(item.items?.some((child) => isPathActive(pathname, child.url)));

                  if (!hasChildren) {
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          render={<Link href={item.url} aria-label={item.title} />}
                          tooltip={item.title}
                          isActive={sectionIsActive}
                        >
                          <Icon />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  }

                  const isOpen = Boolean(query || sectionIsActive || openSections[item.title]);

                  return (
                    <Collapsible
                      key={item.title}
                      open={isOpen}
                      onOpenChange={(open) =>
                        setOpenSections((current) => ({ ...current, [item.title]: open }))
                      }
                      render={<SidebarMenuItem />}
                    >
                      <CollapsibleTrigger
                        render={
                          <SidebarMenuButton
                            tooltip={item.title}
                            isActive={sectionIsActive}
                            className='group/collapsible transition-[background-color,color] duration-200 ease-out motion-reduce:transition-none'
                          />
                        }
                      >
                        <Icon />
                        <span>{item.title}</span>
                        <Icons.chevronRight className='ml-auto transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-panel-open/collapsible:rotate-90 motion-reduce:transition-none' />
                      </CollapsibleTrigger>
                      <CollapsibleContent className='h-(--collapsible-panel-height) overflow-hidden opacity-100 transition-[height,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[height,opacity,transform] data-starting-style:h-0 data-starting-style:-translate-y-1 data-starting-style:opacity-0 data-ending-style:h-0 data-ending-style:-translate-y-1 data-ending-style:opacity-0 motion-reduce:transform-none motion-reduce:transition-none'>
                        <SidebarMenuSub>
                          {item.items?.map((subItem) => {
                            const SubIcon = subItem.icon ? Icons[subItem.icon] : null;
                            return (
                              <SidebarMenuSubItem key={`${item.title}-${subItem.title}`}>
                                <SidebarMenuSubButton
                                  render={<Link href={subItem.url} aria-label={subItem.title} />}
                                  isActive={isPathActive(pathname, subItem.url)}
                                  className={cn(subItem.label && 'pr-8')}
                                >
                                  {SubIcon ? <SubIcon /> : null}
                                  <span>{subItem.title}</span>
                                </SidebarMenuSubButton>
                                {subItem.label ? (
                                  <SidebarMenuBadge>{subItem.label}</SidebarMenuBadge>
                                ) : null}
                              </SidebarMenuSubItem>
                            );
                          })}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </Collapsible>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          ))
        )}
      </SidebarContent>

      <SidebarSeparator />
      <SidebarFooter>
        <UserNav />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
