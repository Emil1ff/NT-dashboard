import type { ReactNode } from 'react';
import { SidebarTrigger } from '@shared/components/ui/Sidebar';
import { Separator } from '@shared/components/ui/Separator';
import { ThemeSelector } from '@shared/components/themes/ThemeSelector';
import { ThemeModeToggle } from '@shared/components/themes/ThemeModeToggle';
import { Breadcrumbs } from '@core/navigation/Breadcrumbs';
import SearchInput from '@core/navigation/SearchInput';
import { UserNav } from '@core/layout/UserNav';
import { LanguageSwitcher } from '@core/layout/LanguageSwitcher';

interface HeaderProps {
  actions?: ReactNode;
}

export default function Header({ actions }: HeaderProps) {
  return (
    <header className='border-border/60 bg-background/85 supports-[backdrop-filter]:bg-background/70 sticky top-0 z-20 shrink-0 border-b backdrop-blur-xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-500'>
      <div className='grid h-16 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 sm:px-4 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,24rem)_minmax(0,1fr)] lg:px-5'>
        <div className='flex min-w-0 items-center gap-2'>
          <SidebarTrigger
            variant='outline'
            size='icon-lg'
            className='shrink-0 rounded-xl shadow-xs transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-px hover:shadow-sm motion-reduce:transform-none motion-reduce:transition-none'
          />
          <Separator
            orientation='vertical'
            className='mx-1 hidden h-5 data-vertical:self-center sm:block'
          />
          <div className='min-w-0'>
            <Breadcrumbs />
          </div>
        </div>

        <div className='hidden min-w-0 lg:block'>
          <SearchInput />
        </div>

        <div className='flex shrink-0 items-center justify-self-end gap-2'>
          <div className='hidden xl:block'>
            <ThemeSelector />
          </div>
          <div className='border-border/70 bg-muted/30 flex items-center gap-0.5 rounded-xl border p-1 shadow-xs'>
            <LanguageSwitcher />
            <ThemeModeToggle />
            {actions}
          </div>
          <UserNav variant='header' />
        </div>
      </div>
    </header>
  );
}
