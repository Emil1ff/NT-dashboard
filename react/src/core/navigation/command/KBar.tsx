'use client';
import { navGroups } from '@core/config/navConfig';
import { KBarAnimator, KBarPortal, KBarPositioner, KBarProvider, KBarSearch } from 'kbar';
import { Kbd } from '@shared/components/ui/Kbd';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import RenderResults from './RenderResult';
import useThemeSwitching from './useThemeSwitching';
import { useFilteredNavGroups } from '@core/navigation/useNav';
import { useI18n } from '@core/i18n/I18nProvider';

export default function KBar({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const filteredGroups = useFilteredNavGroups(navGroups);
  const { t, translateNavigation } = useI18n();

  // These action are for the navigation
  const actions = useMemo(() => {
    // Define navigateTo inside the useMemo callback to avoid dependency array issues
    const navigateTo = (url: string) => {
      router.push(url);
    };

    const allItems = filteredGroups.flatMap((group) => group.items);

    return allItems.flatMap((navItem) => {
      const navTitle = translateNavigation(navItem.title);
      // Only include base action if the navItem has a real URL and is not just a container
      const baseAction =
        navItem.url !== '#'
          ? {
              id: `navigation:${navItem.url}`,
              name: navTitle,
              shortcut: navItem.shortcut,
              keywords: navTitle.toLowerCase(),
              section: t('command.navigation'),
              subtitle: t('command.goTo', { destination: navTitle }),
              perform: () => navigateTo(navItem.url)
            }
          : null;

      // Map child items into actions
      const childActions =
        navItem.items
          ?.filter((childItem) => childItem.url !== navItem.url)
          .map((childItem) => {
            const childTitle = translateNavigation(childItem.title);
            return {
              id: `navigation:${childItem.url}`,
              name: childTitle,
              shortcut: childItem.shortcut,
              keywords: childTitle.toLowerCase(),
              section: navTitle,
              subtitle: t('command.goTo', { destination: childTitle }),
              perform: () => navigateTo(childItem.url)
            };
          }) ?? [];

      // Return only valid actions (ignoring null base actions for containers)
      return baseAction ? [baseAction, ...childActions] : childActions;
    });
  }, [filteredGroups, router, t, translateNavigation]);

  return (
    <KBarProvider actions={actions}>
      <KBarComponent>{children}</KBarComponent>
    </KBarProvider>
  );
}
function KBarComponent({ children }: { children: React.ReactNode }) {
  useThemeSwitching();
  const { t } = useI18n();

  return (
    <>
      <KBarPortal>
        <KBarPositioner className='bg-black/10 supports-backdrop-filter:backdrop-blur-xs fixed inset-0 z-99999 flex items-start! justify-center p-4! pt-[14vh]!'>
          <KBarAnimator className='bg-popover text-popover-foreground ring-foreground/10 relative mx-auto w-full max-w-[600px] overflow-hidden rounded-xl shadow-lg ring-1'>
            <div className='bg-popover sticky top-0 z-10 border-b'>
              <KBarSearch
                defaultPlaceholder={t('command.searchPlaceholder')}
                aria-label={t('command.searchPlaceholder')}
                className='placeholder:text-muted-foreground w-full border-none bg-transparent px-4 py-3.5 text-sm outline-hidden focus:ring-0 focus:outline-hidden'
              />
            </div>
            <div className='h-[400px]'>
              <RenderResults />
            </div>
            <div className='text-muted-foreground flex items-center gap-3 border-t px-3 py-2 text-xs'>
              <span className='flex items-center gap-1'>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> {t('command.navigate')}
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>↵</Kbd> {t('command.open')}
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>esc</Kbd> {t('command.close')}
              </span>
            </div>
          </KBarAnimator>
        </KBarPositioner>
      </KBarPortal>
      {children}
    </>
  );
}
