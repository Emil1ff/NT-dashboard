'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
import { Switch } from '@shared/components/ui/Switch';
import { setCursorGlowPreference, useCursorGlowPreference } from '@shared/lib/cursorGlowPreference';
import { setPageTitlePreference, usePageTitlePreference } from '@shared/lib/pageTitlePreference';
import {
  setNavigationLayoutPreference,
  useNavigationLayoutPreference,
  type NavigationLayout
} from '@shared/lib/navigationLayoutPreference';
import { cn } from '@shared/lib/utils';

function NavigationPreview({ layout }: { layout: NavigationLayout }) {
  return (
    <span className='bg-background flex h-28 w-full overflow-hidden rounded-lg border border-border shadow-xs'>
      <span className='bg-muted/60 flex w-1/4 flex-col gap-1 border-r border-border p-2'>
        <span className='bg-foreground/20 h-2 w-3/4 rounded-sm' />
        {layout === 'sidebar' ? (
          <span className='mt-2 flex flex-col gap-1 pl-1'>
            <span className='bg-primary h-2 w-full rounded-sm' />
            <span className='bg-foreground/15 h-2 w-3/4 rounded-sm' />
            <span className='bg-foreground/15 h-2 w-3/4 rounded-sm' />
          </span>
        ) : (
          <span className='bg-foreground/15 mt-2 h-2 w-full rounded-sm' />
        )}
      </span>
      <span className='flex min-w-0 flex-1 flex-col gap-2 p-2'>
        {layout === 'tabs' ? (
          <span className='flex gap-1 border-b border-border pb-1'>
            <span className='bg-primary h-2 w-1/4 rounded-sm' />
            <span className='bg-muted h-2 w-1/4 rounded-sm' />
            <span className='bg-muted h-2 w-1/4 rounded-sm' />
          </span>
        ) : (
          <span className='bg-foreground/20 h-2 w-1/3 rounded-sm' />
        )}
        <span className='bg-muted h-8 w-full rounded-sm' />
        <span className='bg-muted h-4 w-2/3 rounded-sm' />
      </span>
    </span>
  );
}

export function AppearancePreferences() {
  const { t } = useI18n();
  const layout = useNavigationLayoutPreference();
  const glowEnabled = useCursorGlowPreference();
  const showPageTitles = usePageTitlePreference();
  const choices: { value: NavigationLayout; label: string; description: string }[] = [
    {
      value: 'tabs',
      label: t('settings.tabs'),
      description: t('settings.tabsDescription')
    },
    {
      value: 'sidebar',
      label: t('settings.sidebar'),
      description: t('settings.sidebarDescription')
    }
  ];

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t('settings.navigationLayout')}</CardTitle>
          <CardDescription>{t('settings.navigationLayoutDescription')}</CardDescription>
        </CardHeader>
        <CardContent className='grid gap-4'>
          <div className='grid gap-3 sm:grid-cols-2'>
            {choices.map((choice) => {
              const selected = layout === choice.value;
              return (
                <button
                  key={choice.value}
                  type='button'
                  aria-pressed={selected}
                  onClick={() => setNavigationLayoutPreference(choice.value)}
                  className={cn(
                    'flex min-w-0 flex-col gap-2 rounded-xl border p-2 text-left transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    selected ? 'border-primary bg-primary/5' : 'border-border'
                  )}
                >
                  <NavigationPreview layout={choice.value} />
                  <span className='flex w-full items-center gap-2 px-0.5 text-sm font-medium'>
                    <span className='flex-1'>{choice.label}</span>
                    {selected && <Icons.check className='text-primary size-4' aria-hidden='true' />}
                  </span>
                  <span className='text-muted-foreground px-0.5 text-xs'>{choice.description}</span>
                </button>
              );
            })}
          </div>
          <div className='flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border p-4'>
            <div className='min-w-0'>
              <p className='font-medium'>{t('settings.pageTitles')}</p>
              <p className='text-muted-foreground mt-1 text-sm'>
                {t('settings.pageTitlesDescription')}
              </p>
            </div>
            <Switch
              checked={showPageTitles}
              onCheckedChange={setPageTitlePreference}
              aria-label={t('settings.pageTitles')}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('theme.effects')}</CardTitle>
          <CardDescription>{t('theme.effectsDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className='flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border p-4'>
            <div className='min-w-0'>
              <p className='font-medium'>{t('theme.cursorGlow')}</p>
              <p className='text-muted-foreground mt-1 text-sm'>
                {t('theme.cursorGlowDescription')}
              </p>
            </div>
            <Switch
              checked={glowEnabled}
              onCheckedChange={setCursorGlowPreference}
              aria-label={t('theme.cursorGlow')}
            />
          </div>
        </CardContent>
      </Card>
    </>
  );
}
