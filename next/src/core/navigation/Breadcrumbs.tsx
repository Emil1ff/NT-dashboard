'use client';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from '@shared/components/ui/Breadcrumb';
import { useBreadcrumbs } from '@core/navigation/useBreadcrumbs';
import { Icons } from '@shared/components/Icons';
import { Fragment } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';

export function Breadcrumbs() {
  const items = useBreadcrumbs();
  const { translateNavigation } = useI18n();
  if (items.length === 0) return null;

  return (
    <Breadcrumb className='min-w-0'>
      <BreadcrumbList className='flex-nowrap gap-1.5'>
        {items.map((item, index) => (
          <Fragment key={item.title}>
            {index !== items.length - 1 && (
              <BreadcrumbItem className='hidden md:block'>
                <BreadcrumbLink href={item.link}>{translateNavigation(item.title)}</BreadcrumbLink>
              </BreadcrumbItem>
            )}
            {index < items.length - 1 && (
              <BreadcrumbSeparator className='hidden md:block'>
                <Icons.slash />
              </BreadcrumbSeparator>
            )}
            {index === items.length - 1 && (
              <BreadcrumbPage className='block max-w-32 truncate text-sm font-semibold tracking-tight sm:max-w-56 md:max-w-72 lg:max-w-none'>
                {translateNavigation(item.title)}
              </BreadcrumbPage>
            )}
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
