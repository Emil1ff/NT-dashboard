'use client';

import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';
import { cn } from '@shared/lib/utils';

export type DataTableEmptyStateVariant = 'no-data' | 'no-results';

interface DataTableEmptyStateProps {
  variant: DataTableEmptyStateVariant;
  className?: string;
}

const emptyStateArtwork: Record<DataTableEmptyStateVariant, string> = {
  'no-data': 'assets/empty-states/no-data.png',
  'no-results': 'assets/empty-states/no-search-results.png'
};

export function DataTableEmptyState({ variant, className }: DataTableEmptyStateProps) {
  const { t } = useSharedI18n();
  const isSearchEmpty = variant === 'no-results';
  const imageUrl = `${import.meta.env.BASE_URL}${emptyStateArtwork[variant]}`;

  return (
    <div
      data-slot='data-table-empty-state'
      data-variant={variant}
      className={cn(
        'flex min-h-64 w-full flex-col items-center justify-center gap-3 overflow-hidden px-6 py-8 text-center sm:min-h-72 sm:flex-row sm:gap-8 sm:px-10 sm:text-left',
        'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-500',
        className
      )}
    >
      <div className='relative flex w-full max-w-52 shrink-0 items-center justify-center sm:max-w-60'>
        <div className='absolute inset-8 rounded-full bg-primary/10 blur-2xl' aria-hidden='true' />
        <img
          src={imageUrl}
          alt=''
          width={768}
          height={512}
          decoding='async'
          draggable={false}
          className='relative h-auto w-full select-none object-contain drop-shadow-[0_18px_35px_color-mix(in_srgb,var(--foreground)_12%,transparent)]'
        />
      </div>

      <div className='max-w-sm space-y-2'>
        <h3 className='text-base font-semibold text-foreground sm:text-lg'>
          {t(isSearchEmpty ? 'table.empty.noResults.title' : 'table.empty.noData.title')}
        </h3>
        <p className='text-sm leading-6 text-muted-foreground'>
          {t(
            isSearchEmpty
              ? 'table.empty.noResults.description'
              : 'table.empty.noData.description'
          )}
        </p>
      </div>
    </div>
  );
}
