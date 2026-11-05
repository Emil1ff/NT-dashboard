'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from '@shared/components/themes/ThemeProvider';
import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { useThemeConfig } from '@shared/components/themes/ActiveTheme';
import { THEMES } from '@shared/components/themes/themeConfig';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
import { cn } from '@shared/lib/utils';
import { AppearancePreferences } from '@features/settings/components/AppearancePreferences';

type AppearanceMode = 'light' | 'dark' | 'system';

function subscribeToHydration() {
  return () => {};
}

function useHydrated() {
  return useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  );
}

function PreviewPane({ dark }: { dark: boolean }) {
  return (
    <span
      className={cn(
        'flex h-full min-w-0 flex-1 gap-1.5 p-2',
        dark ? 'bg-[#111827]' : 'bg-[#f8fafc]'
      )}
    >
      <span className={cn('w-1/4 rounded-sm', dark ? 'bg-[#334155]' : 'bg-[#cbd5e1]')} />
      <span className='flex min-w-0 flex-1 flex-col gap-1.5'>
        <span className={cn('h-2 w-2/3 rounded-sm', dark ? 'bg-[#64748b]' : 'bg-[#94a3b8]')} />
        <span className={cn('h-5 w-full rounded-sm', dark ? 'bg-[#1e293b]' : 'bg-white')} />
      </span>
    </span>
  );
}

function ModePreview({ mode }: { mode: AppearanceMode }) {
  return (
    <span className='flex h-28 w-full overflow-hidden rounded-lg border border-border shadow-xs'>
      {mode === 'system' ? (
        <>
          <PreviewPane dark={false} />
          <PreviewPane dark />
        </>
      ) : (
        <PreviewPane dark={mode === 'dark'} />
      )}
    </span>
  );
}

export function GeneralSettings() {
  const { t, translateNavigation } = useI18n();
  const { activeTheme, setActiveTheme } = useThemeConfig();
  const { theme: appearanceMode, resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const modes: { value: AppearanceMode; label: string; icon: typeof Icons.sun }[] = [
    { value: 'light', label: t('theme.lightMode'), icon: Icons.sun },
    { value: 'dark', label: t('theme.darkMode'), icon: Icons.moon },
    { value: 'system', label: t('theme.systemMode'), icon: Icons.desktop }
  ];

  return (
    <PageContainer
      pageTitle={translateNavigation('Tənzimləmələr')}
      pageDescription={t('theme.appearanceDescription')}
    >
      <div className='grid w-full min-w-0 gap-5'>
        <Card>
          <CardHeader>
            <CardTitle>{t('theme.list')}</CardTitle>
            <CardDescription>{t('theme.select')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5'>
              {THEMES.map((theme) => {
                const label =
                  theme.value === 'notebook'
                    ? t('theme.notebook')
                    : theme.value === 'light-green'
                      ? t('theme.lightGreen')
                      : theme.name;
                const selected = activeTheme === theme.value;

                return (
                  <button
                    key={theme.value}
                    type='button'
                    aria-pressed={selected}
                    onClick={() => setActiveTheme(theme.value)}
                    className={cn(
                      'group flex min-w-0 flex-col gap-2 rounded-xl border p-2 text-left transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                      selected ? 'border-primary bg-primary/5' : 'border-border'
                    )}
                  >
                    <span
                      data-theme={theme.value}
                      className={cn(
                        'bg-background flex h-20 w-full flex-col overflow-hidden rounded-lg border shadow-xs',
                        hydrated && resolvedTheme === 'dark' && 'dark'
                      )}
                    >
                      <span className='bg-primary h-3 w-full' />
                      <span className='flex flex-1 gap-1 p-2'>
                        <span className='bg-muted h-full w-1/4 rounded-sm' />
                        <span className='flex flex-1 flex-col gap-1'>
                          <span className='bg-foreground/20 h-2 w-2/3 rounded-sm' />
                          <span className='bg-muted h-5 w-full rounded-sm' />
                        </span>
                      </span>
                    </span>
                    <span className='flex w-full items-center justify-between gap-1 px-0.5 text-sm font-medium'>
                      <span className='truncate'>{label}</span>
                      {selected && (
                        <Icons.check className='text-primary size-4 shrink-0' aria-hidden='true' />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('theme.mode')}</CardTitle>
            <CardDescription>{t('theme.modeDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
              {modes.map((mode) => {
                const selected = hydrated && appearanceMode === mode.value;
                const Icon = mode.icon;

                return (
                  <button
                    key={mode.value}
                    type='button'
                    aria-pressed={selected}
                    onClick={() => setTheme(mode.value)}
                    className={cn(
                      'flex min-w-0 flex-col gap-2 rounded-xl border p-2 text-left transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                      selected ? 'border-primary bg-primary/5' : 'border-border'
                    )}
                  >
                    <ModePreview mode={mode.value} />
                    <span className='flex w-full items-center gap-2 px-0.5 text-sm font-medium'>
                      <Icon className='size-4 shrink-0' aria-hidden='true' />
                      <span className='flex-1'>{mode.label}</span>
                      {selected && (
                        <Icons.check className='text-primary size-4 shrink-0' aria-hidden='true' />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
        <AppearancePreferences />
      </div>
    </PageContainer>
  );
}
