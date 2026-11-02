'use client';
import { useKBar } from 'kbar';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import { Kbd } from '@shared/components/ui/Kbd';
import { useI18n } from '@core/i18n/I18nProvider';

export default function SearchInput() {
  const { query } = useKBar();
  const { t } = useI18n();
  return (
    <div className='w-full min-w-0'>
      <Button
        type='button'
        variant='outline'
        className='h-9 w-full justify-start rounded-xl px-3 text-sm font-normal shadow-none transition-[box-shadow] duration-200 hover:shadow-xs motion-reduce:transition-none'
        onClick={query.toggle}
      >
        <Icons.search data-icon='inline-start' aria-hidden='true' />
        <span className='truncate'>{t('common.search')}</span>
        <Kbd className='ml-auto hidden border border-border/60 shadow-xs sm:inline-flex'>⌘ K</Kbd>
      </Button>
    </div>
  );
}
