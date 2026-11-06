'use client';
import { useKBar } from 'kbar';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import { Kbd } from '@shared/components/ui/Kbd';
import { useI18n } from '@core/i18n/I18nProvider';
import { cn } from '@shared/lib/utils';

interface SearchInputProps {
  compact?: boolean;
  className?: string;
}

export default function SearchInput({ compact = false, className }: SearchInputProps) {
  const { query } = useKBar();
  const { t } = useI18n();

  if (compact) {
    return (
      <Button
        type='button'
        variant='ghost'
        size='icon'
        className={cn('rounded-lg', className)}
        aria-label={t('command.searchPlaceholder')}
        title={t('command.searchPlaceholder')}
        onClick={query.toggle}
      >
        <Icons.search aria-hidden='true' />
      </Button>
    );
  }

  return (
    <div className={cn('w-full min-w-0', className)}>
      <Button
        type='button'
        variant='outline'
        className='h-9 w-full justify-start rounded-xl px-3 text-sm font-normal shadow-none transition-[box-shadow] duration-200 hover:shadow-xs motion-reduce:transition-none'
        aria-label={t('command.searchPlaceholder')}
        onClick={query.toggle}
      >
        <Icons.search data-icon='inline-start' aria-hidden='true' />
        <span className='truncate'>{t('command.searchPlaceholder')}</span>
        <Kbd className='ml-auto hidden border border-border/60 shadow-xs sm:inline-flex'>⌘ K</Kbd>
      </Button>
    </div>
  );
}
