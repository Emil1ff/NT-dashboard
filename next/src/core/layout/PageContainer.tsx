import React from 'react';
import { PageNavigationHeader } from '@core/layout/PageNavigationHeader';
import type { InfobarContent } from '@shared/components/ui/Infobar';
import { cn } from '@shared/lib/utils';
import { LocalizedPageMessage } from '@core/layout/LocalizedPageMessage';

interface PageContainerProps {
  children: React.ReactNode;
  isLoading?: boolean;
  access?: boolean;
  accessFallback?: React.ReactNode;
  pageTitle?: string;
  pageDescription?: string;
  infoContent?: InfobarContent;
  pageHeaderAction?: React.ReactNode;
  scrollMode?: 'page' | 'contained';
}

function PageSkeleton() {
  return (
    <div role='status' className='flex flex-1 animate-pulse flex-col gap-4 p-4 md:px-6'>
      <span className='sr-only'>
        <LocalizedPageMessage kind='loading' />
      </span>
      <div className='flex items-center justify-between'>
        <div>
          <div className='bg-muted mb-2 h-8 w-48 rounded' />
          <div className='bg-muted h-4 w-96 rounded' />
        </div>
      </div>
      <div className='bg-muted mt-6 h-40 w-full rounded-lg' />
      <div className='bg-muted h-40 w-full rounded-lg' />
    </div>
  );
}

export default function PageContainer({
  children,
  isLoading = false,
  access = true,
  accessFallback,
  pageTitle,
  pageDescription,
  infoContent,
  pageHeaderAction,
  scrollMode = 'page'
}: PageContainerProps) {
  if (!access) {
    return (
      <div role='status' className='flex flex-1 items-center justify-center p-4 md:px-6'>
        {accessFallback ?? (
          <div className='text-muted-foreground text-center text-lg'>
            <LocalizedPageMessage kind='noAccess' />
          </div>
        )}
      </div>
    );
  }

  const content = isLoading ? <PageSkeleton /> : children;

  const hasHeader = pageTitle || pageHeaderAction;

  return (
    <div
      className={cn(
        'flex min-h-0 flex-1 flex-col px-4 pt-2 pb-4 md:px-6 md:pt-4',
        scrollMode === 'contained' ? 'overflow-hidden' : 'overflow-y-auto'
      )}
    >
      {hasHeader && (
        <PageNavigationHeader
          pageTitle={pageTitle}
          pageDescription={pageDescription}
          infoContent={infoContent}
          pageHeaderAction={pageHeaderAction}
        />
      )}
      {content}
    </div>
  );
}
