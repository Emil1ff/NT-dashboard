'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navGroups } from '@core/config/navConfig';
import { BrandLogo } from '@shared/components/BrandLogo';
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
import { cn } from '@shared/lib/utils';
import { useI18n } from '@core/i18n/I18nProvider';
import { useNavigationLayoutPreference } from '@shared/lib/navigationLayoutPreference';

function isPathActive(pathname: string, url: string): boolean {
  return url !== '#' && (pathname === url || pathname.startsWith(`${url}/`));
}

function isPageActive(pathname: string, url: string): boolean {
  return url !== '#' && pathname === url;
}

export default function AppSidebar() {
  const pathname = usePathname();
  const { t, translateNavigation } = useI18n();
  const accessibleGroups = useFilteredNavGroups(navGroups);
  const [openSection, setOpenSection] = useState<string | null | undefined>(undefined);
  const navigationLayout = useNavigationLayoutPreference();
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

  return (
    <Sidebar variant='inset' collapsible='icon'>
      <SidebarContent>
        <SidebarHeader className='mx-2 mt-2 shrink-0 rounded-xl border border-slate-200 bg-white px-2 py-2 transition-[margin,padding] duration-200 ease-out dark:border-slate-200 dark:bg-white group-data-[collapsible=icon]:mx-1 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:py-1 motion-reduce:transition-none'>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size='lg'
                render={<Link href='/dashboard/overview' aria-label='MIB POS' />}
                className='h-14! justify-center bg-transparent! p-1.5! hover:bg-transparent! hover:text-inherit! active:bg-transparent! data-active:bg-transparent! group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-0!'
              >
                <BrandLogo className='h-10 w-auto max-w-none group-data-[collapsible=icon]:hidden' />
                <span className='hidden size-8 overflow-hidden group-data-[collapsible=icon]:block'>
                  <BrandLogo className='h-8 w-auto max-w-none' />
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        {localizedGroups.length === 0 ? (
          <Empty className='border-0 py-8 group-data-[collapsible=icon]:hidden'>
            <EmptyHeader>
              <EmptyMedia variant='icon'>
                <Icons.search />
              </EmptyMedia>
              <EmptyDescription>{t('nav.noResults')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          localizedGroups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel className='text-[13px]'>{group.label}</SidebarGroupLabel>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon ? Icons[item.icon] : Icons.circle;
                  const hasChildren =
                    Boolean(item.items?.length) &&
                    (item.url === '#' || navigationLayout === 'sidebar');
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
                          className='text-[15px]'
                        >
                          <Icon />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  }

                  const sectionKey =
                    item.url === '#' ? (item.items?.[0]?.url ?? item.title) : item.url;
                  const isOpen = sectionIsActive || openSection === sectionKey;

                  return (
                    <Collapsible
                      key={item.title}
                      open={isOpen}
                      onOpenChange={(open) =>
                        setOpenSection((current) => {
                          if (!open && sectionIsActive) return current;
                          if (open) return sectionKey;
                          return current === sectionKey || current === undefined ? null : current;
                        })
                      }
                      render={<SidebarMenuItem />}
                    >
                      <CollapsibleTrigger
                        render={
                          <SidebarMenuButton
                            tooltip={item.title}
                            isActive={sectionIsActive}
                            className='group/collapsible text-[15px] transition-[background-color,color] duration-200 ease-out motion-reduce:transition-none'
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
                                  isActive={isPageActive(pathname, subItem.url)}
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
