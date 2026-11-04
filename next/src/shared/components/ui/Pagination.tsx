'use client';

import * as React from 'react';

import { cn } from '@shared/lib/utils';
import { Button } from '@shared/components/ui/Button';
import { IconChevronLeft, IconChevronRight, IconDots } from '@tabler/icons-react';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

function Pagination({ className, ...props }: React.ComponentProps<'nav'>) {
  const { t } = useSharedI18n();
  return (
    <nav
      aria-label={t('pagination.label')}
      data-slot='pagination'
      className={cn('mx-auto flex w-full justify-center', className)}
      {...props}
    />
  );
}

function PaginationContent({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot='pagination-content'
      className={cn('flex items-center gap-0.5', className)}
      {...props}
    />
  );
}

function PaginationItem({ ...props }: React.ComponentProps<'li'>) {
  return <li data-slot='pagination-item' {...props} />;
}

type PaginationLinkProps = {
  isActive?: boolean;
} & Pick<React.ComponentProps<typeof Button>, 'size'> &
  React.ComponentProps<'a'>;

function PaginationLink({ className, isActive, size = 'icon', ...props }: PaginationLinkProps) {
  return (
    <Button
      variant={isActive ? 'outline' : 'ghost'}
      size={size}
      className={cn(className)}
      nativeButton={false}
      render={
        // oxlint-disable-next-line jsx-a11y/anchor-has-content -- link text arrives via props from Button's render composition
        <a
          aria-current={isActive ? 'page' : undefined}
          data-slot='pagination-link'
          data-active={isActive}
          {...props}
        />
      }
    />
  );
}

function PaginationPrevious({
  className,
  text,
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  const { t } = useSharedI18n();
  return (
    <PaginationLink
      aria-label={t('pagination.previous')}
      size='default'
      className={cn('pl-1.5!', className)}
      {...props}
    >
      <IconChevronLeft data-icon='inline-start' />
      <span className='hidden sm:block'>{text ?? t('common.previous')}</span>
    </PaginationLink>
  );
}

function PaginationNext({
  className,
  text,
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  const { t } = useSharedI18n();
  return (
    <PaginationLink
      aria-label={t('pagination.next')}
      size='default'
      className={cn('pr-1.5!', className)}
      {...props}
    >
      <span className='hidden sm:block'>{text ?? t('common.next')}</span>
      <IconChevronRight data-icon='inline-end' />
    </PaginationLink>
  );
}

function PaginationEllipsis({ className, ...props }: React.ComponentProps<'span'>) {
  const { t } = useSharedI18n();
  return (
    <span
      aria-hidden
      data-slot='pagination-ellipsis'
      className={cn(
        "flex size-8 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <IconDots />
      <span className='sr-only'>{t('pagination.more')}</span>
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious
};
