'use client';

import { useEffect, useState } from 'react';
import { SidebarTrigger } from '@shared/components/ui/Sidebar';
import { Separator } from '@shared/components/ui/Separator';
import { Breadcrumbs } from '@core/navigation/Breadcrumbs';
import SearchInput from '@core/navigation/SearchInput';
import { UserNav } from '@core/layout/UserNav';
import { usePosBranch } from '@core/layout/PosBranchGate';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { Icons } from '@shared/components/Icons';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';

function BranchSwitcher() {
  const { t } = useI18n();
  const { branches, selectedBranch, selectBranch } = usePosBranch();
  const selectedLabel = selectedBranch.code
    ? `${selectedBranch.name} · ${selectedBranch.code}`
    : selectedBranch.name;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant='ghost'
            size='icon'
            className='size-8 rounded-lg'
            aria-label={`${t('branch.choose')}: ${selectedLabel}`}
            title={selectedLabel}
          />
        }
      >
        <Icons.store />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' sideOffset={8} className='w-72 rounded-xl p-2'>
        <DropdownMenuGroup>
          <DropdownMenuLabel className='rounded-lg bg-muted/50 px-3 py-2.5'>
            <span className='block text-[11px] font-medium tracking-wide text-muted-foreground uppercase'>
              {t('branch.label')}
            </span>
            <span className='mt-1 block truncate text-sm font-semibold text-foreground'>
              {selectedBranch.name}
            </span>
            {selectedBranch.code && (
              <span className='mt-0.5 block truncate font-mono text-[11px] text-muted-foreground'>
                {selectedBranch.code}
              </span>
            )}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {branches.map((branch) => {
            const selected = branch.id === selectedBranch.id;
            return (
              <DropdownMenuItem
                key={branch.id}
                className='gap-3 px-2.5 py-2'
                onClick={() => selectBranch(branch.id)}
              >
                <span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                  <Icons.store className='size-4' />
                </span>
                <span className='min-w-0 flex-1'>
                  <span className='block truncate font-medium'>{branch.name}</span>
                  {branch.code && (
                    <span className='block truncate font-mono text-[11px] text-muted-foreground'>
                      {branch.code}
                    </span>
                  )}
                </span>
                {selected && <Icons.check className='text-primary' />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FullscreenToggle() {
  const { t } = useI18n();
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    update();
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  const supported =
    typeof document !== 'undefined' &&
    typeof document.documentElement.requestFullscreen === 'function' &&
    typeof document.exitFullscreen === 'function';
  const label = t(fullscreen ? 'header.exitFullscreen' : 'header.enterFullscreen');

  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      className='size-8 rounded-lg'
      aria-label={label}
      title={label}
      disabled={!supported}
      onClick={() => {
        if (!supported) return;
        const operation = document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen();
        void operation.catch(() => undefined);
      }}
    >
      {fullscreen ? <Icons.minimize /> : <Icons.maximize />}
    </Button>
  );
}

export default function Header() {
  return (
    <header className='border-border/60 bg-background/85 supports-[backdrop-filter]:bg-background/70 sticky top-0 z-20 shrink-0 border-b backdrop-blur-xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-500'>
      <div className='grid min-h-16 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-3 py-2 sm:px-4 lg:h-16 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,24rem)_minmax(0,1fr)] lg:gap-3 lg:px-5 lg:py-0'>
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

        <div className='col-start-2 row-start-1 flex shrink-0 items-center justify-self-end gap-1.5 sm:gap-2 lg:col-start-auto lg:row-start-auto'>
          <div className='rounded-xl border border-border/70 bg-background p-1 shadow-xs lg:hidden'>
            <SearchInput compact />
          </div>
          <div className='rounded-xl border border-border/70 bg-background p-1 shadow-xs'>
            <BranchSwitcher />
          </div>
          <div className='rounded-xl border border-border/70 bg-background p-1 shadow-xs'>
            <FullscreenToggle />
          </div>
          <UserNav variant='header' />
        </div>
      </div>
    </header>
  );
}
