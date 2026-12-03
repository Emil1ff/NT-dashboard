'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent } from '@shared/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Input } from '@shared/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import type {
  OverviewCardDestination,
  OverviewCardLayout,
  OverviewMetric,
  OverviewMetricId,
  OverviewPeriodMode
} from '@services/api/overview/overviewTypes';
import { defaultOverviewCardDestination, overviewMetricPresentation } from './OverviewStats';

interface OverviewControlsProps {
  period: OverviewPeriodMode;
  fromDate: string;
  toDate: string;
  loading: boolean;
  metrics: OverviewMetric[];
  layout: OverviewCardLayout;
  onPeriodChange: (period: OverviewPeriodMode) => void;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onCustomPeriodApply: () => void;
  onLayoutChange: (layout: OverviewCardLayout) => void;
}

const destinations: OverviewCardDestination[] = ['top', 'panel', 'other'];

function effectiveDestination(
  layout: OverviewCardLayout,
  metricId: OverviewMetricId
): OverviewCardDestination {
  return layout[metricId] ?? defaultOverviewCardDestination(metricId);
}

export function OverviewControls({
  period,
  fromDate,
  toDate,
  loading,
  metrics,
  layout,
  onPeriodChange,
  onFromDateChange,
  onToDateChange,
  onCustomPeriodApply,
  onLayoutChange
}: OverviewControlsProps) {
  const { t } = useI18n();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [destinationFilter, setDestinationFilter] = useState<OverviewCardDestination | 'all'>(
    'all'
  );
  const [search, setSearch] = useState('');
  const [draftLayout, setDraftLayout] = useState<OverviewCardLayout>(layout);
  const customPeriodInvalid = !fromDate || !toDate || fromDate > toDate;

  const counts = useMemo(
    () =>
      metrics.reduce<Record<OverviewCardDestination, number>>(
        (result, metric) => {
          result[effectiveDestination(layout, metric.id)] += 1;
          return result;
        },
        { top: 0, panel: 0, other: 0 }
      ),
    [layout, metrics]
  );

  const visibleMetrics = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return metrics.filter((metric) => {
      if (
        destinationFilter !== 'all' &&
        effectiveDestination(draftLayout, metric.id) !== destinationFilter
      ) {
        return false;
      }
      const label = t(overviewMetricPresentation[metric.id].label).toLocaleLowerCase();
      return normalizedSearch.length === 0 || label.includes(normalizedSearch);
    });
  }, [destinationFilter, draftLayout, metrics, search, t]);

  function openSettings(filter: OverviewCardDestination | 'all') {
    setDraftLayout(layout);
    setDestinationFilter(filter);
    setSearch('');
    setSettingsOpen(true);
  }

  function updateDestination(metricId: OverviewMetricId, destination: OverviewCardDestination) {
    setDraftLayout((current) => ({ ...current, [metricId]: destination }));
  }

  function resetLayout() {
    setDraftLayout({});
    setDestinationFilter('all');
  }

  function saveLayout() {
    const normalized = metrics.reduce<OverviewCardLayout>((result, metric) => {
      const destination = effectiveDestination(draftLayout, metric.id);
      if (destination !== defaultOverviewCardDestination(metric.id)) {
        result[metric.id] = destination;
      }
      return result;
    }, {});
    onLayoutChange(normalized);
    setSettingsOpen(false);
  }

  return (
    <>
      <Card>
        <CardContent className='flex flex-col gap-4 py-4'>
          <div className='flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between'>
            <div className='flex flex-wrap items-center gap-2'>
              <span className='text-sm font-semibold'>{t('overview.period.label')}</span>
              <Select
                value={period}
                onValueChange={(value) => value && onPeriodChange(value as OverviewPeriodMode)}
              >
                <SelectTrigger className='h-9 min-w-44 font-medium'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align='start'>
                  <SelectGroup>
                    <SelectItem value='today'>{t('overview.period.today')}</SelectItem>
                    <SelectItem value='month'>{t('overview.period.month')}</SelectItem>
                    <SelectItem value='custom'>{t('overview.period.custom')}</SelectItem>
                    <SelectItem value='all'>{t('overview.period.all')}</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              {period === 'custom' && (
                <div className='flex flex-wrap items-center gap-2'>
                  <Input
                    type='date'
                    value={fromDate}
                    max={toDate || undefined}
                    aria-label={t('overview.period.from')}
                    onChange={(event) => onFromDateChange(event.target.value)}
                    className='h-9 w-auto'
                  />
                  <span className='text-muted-foreground'>—</span>
                  <Input
                    type='date'
                    value={toDate}
                    min={fromDate || undefined}
                    aria-label={t('overview.period.to')}
                    onChange={(event) => onToDateChange(event.target.value)}
                    className='h-9 w-auto'
                  />
                  <Button onClick={onCustomPeriodApply} disabled={loading || customPeriodInvalid}>
                    {loading && <Icons.refresh aria-hidden='true' className='animate-spin' />}
                    {t('overview.period.apply')}
                  </Button>
                </div>
              )}
              {loading && period !== 'custom' && (
                <Badge variant='secondary' className='gap-1.5'>
                  <Icons.refresh aria-hidden='true' className='animate-spin' />
                  {t('overview.period.updating')}
                </Badge>
              )}
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              <Button variant='outline' onClick={() => openSettings('top')}>
                {t('overview.cards.top')} <Badge variant='secondary'>{counts.top}</Badge>
              </Button>
              <Button variant='outline' onClick={() => openSettings('panel')}>
                {t('overview.cards.panel')} <Badge variant='secondary'>{counts.panel}</Badge>
              </Button>
              <Button variant='outline' onClick={() => openSettings('other')}>
                {t('overview.cards.other')} <Badge variant='secondary'>{counts.other}</Badge>
              </Button>
              <Button variant='secondary' onClick={() => openSettings('all')}>
                <Icons.settings aria-hidden='true' />
                {t('overview.cards.choose')}
              </Button>
            </div>
          </div>

          <div className='grid gap-2 border-t pt-3 text-xs text-muted-foreground md:grid-cols-2'>
            <div className='flex items-start gap-2'>
              <Badge variant='secondary'>{t('overview.period.changes')}</Badge>
              <span>{t('overview.period.changesDescription')}</span>
            </div>
            <div className='flex items-start gap-2'>
              <Badge variant='outline'>{t('overview.period.current')}</Badge>
              <span>{t('overview.period.currentDescription')}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className='grid max-h-[min(88dvh,760px)] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl'>
          <DialogHeader className='border-b px-6 py-5 pr-12'>
            <DialogTitle>{t('overview.cards.dialogTitle')}</DialogTitle>
            <DialogDescription>{t('overview.cards.dialogDescription')}</DialogDescription>
          </DialogHeader>

          <div className='grid gap-3 border-b px-6 py-4 md:grid-cols-[minmax(0,1fr)_auto]'>
            <div className='relative'>
              <Icons.search
                aria-hidden='true'
                className='absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('overview.cards.search')}
                className='pl-8'
              />
            </div>
            <div className='flex flex-wrap gap-1'>
              {(['all', ...destinations] as const).map((destination) => (
                <Button
                  key={destination}
                  size='sm'
                  variant={destinationFilter === destination ? 'secondary' : 'ghost'}
                  onClick={() => setDestinationFilter(destination)}
                >
                  {t(`overview.cards.filter.${destination}`)}
                </Button>
              ))}
            </div>
          </div>

          <div className='min-h-0 overflow-y-auto px-6'>
            {visibleMetrics.map((metric) => {
              const presentation = overviewMetricPresentation[metric.id];
              const Icon = Icons[presentation.icon];
              return (
                <div
                  key={metric.id}
                  className='flex items-center justify-between gap-4 border-b py-3 last:border-b-0'
                >
                  <div className='flex min-w-0 items-center gap-3'>
                    <Badge variant='secondary' className='size-8 shrink-0 p-0'>
                      <Icon aria-hidden='true' />
                    </Badge>
                    <span className='truncate font-medium'>{t(presentation.label)}</span>
                  </div>
                  <Select
                    value={effectiveDestination(draftLayout, metric.id)}
                    onValueChange={(value) =>
                      value && updateDestination(metric.id, value as OverviewCardDestination)
                    }
                  >
                    <SelectTrigger className='h-9 min-w-40'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value='top'>{t('overview.cards.top')}</SelectItem>
                        <SelectItem value='panel'>{t('overview.cards.panel')}</SelectItem>
                        <SelectItem value='other'>{t('overview.cards.other')}</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              );
            })}
            {visibleMetrics.length === 0 && (
              <p className='py-12 text-center text-sm text-muted-foreground'>
                {t('overview.cards.empty')}
              </p>
            )}
          </div>

          <DialogFooter className='mx-0 mb-0 justify-between rounded-none px-6 py-4 sm:justify-between'>
            <Button variant='outline' onClick={resetLayout}>
              {t('overview.cards.reset')}
            </Button>
            <Button onClick={saveLayout}>{t('overview.cards.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
