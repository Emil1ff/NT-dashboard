'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { findTabbedNavigation } from '@core/config/navConfig';
import { useI18n } from '@core/i18n/I18nProvider';
import { Heading } from '@shared/components/ui/Heading';
import type { InfobarContent } from '@shared/components/ui/Infobar';
import { cn } from '@shared/lib/utils';
import { useNavigationLayoutPreference } from '@shared/lib/navigationLayoutPreference';
import { usePageTitlePreference } from '@shared/lib/pageTitlePreference';
import { useFilteredNavItems } from '@core/navigation/useNav';

interface PageNavigationHeaderProps {
  pageTitle?: string;
  pageDescription?: string;
  infoContent?: InfobarContent;
  pageHeaderAction?: ReactNode;
}

export function PageNavigationHeader({
  pageTitle,
  pageDescription,
  infoContent,
  pageHeaderAction
}: PageNavigationHeaderProps) {
  const pathname = usePathname();
  const { translateNavigation } = useI18n();
  const activeModule = findTabbedNavigation(pathname);
  const accessibleTabs = useFilteredNavItems(activeModule?.items ?? []);
  const navigationLayout = useNavigationLayoutPreference();
  const showPageTitles = usePageTitlePreference();
  const title =
    activeModule && navigationLayout === 'tabs'
      ? translateNavigation(activeModule.title)
      : (pageTitle ?? '');
  const showTabs = Boolean(activeModule && navigationLayout === 'tabs');

  if (!showPageTitles && !pageHeaderAction && !showTabs) {
    return <h2 className='sr-only'>{title}</h2>;
  }

  return (
    <div className='mb-4 shrink-0 space-y-4'>
      {!showPageTitles && <h2 className='sr-only'>{title}</h2>}
      {(showPageTitles || pageHeaderAction) && (
        <div className='flex flex-wrap items-start justify-between gap-4'>
          {showPageTitles && (
            <Heading
              title={title}
              description={activeModule ? '' : (pageDescription ?? '')}
              infoContent={infoContent}
            />
          )}
          {pageHeaderAction && <div className='shrink-0'>{pageHeaderAction}</div>}
        </div>
      )}
      {activeModule && showTabs && (
        <nav aria-label={title} className='overflow-x-auto border-b'>
          <div className='flex min-w-max gap-1'>
            {accessibleTabs.map((tab) => (
              <Link
                key={tab.url}
                href={tab.url}
                scroll={false}
                aria-current={pathname === tab.url ? 'page' : undefined}
                className={cn(
                  'border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                  pathname === tab.url
                    ? 'border-primary text-primary'
                    : 'text-muted-foreground hover:text-foreground border-transparent'
                )}
              >
                {translateNavigation(tab.title)}
                {tab.label && (
                  <span className='bg-muted text-muted-foreground ml-2 rounded px-1.5 py-0.5 text-xs'>
                    {tab.label}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
