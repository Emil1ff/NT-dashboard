import { KBarResults, useMatches, type ActionImpl } from 'kbar';
import type { ComponentProps } from 'react';
import ResultItem from './ResultItem';
import { useI18n } from '@core/i18n/I18nProvider';

function CommandResultItem({ action, active }: { action: ActionImpl; active: boolean }) {
  const { rootActionId } = useMatches();
  return <ResultItem action={action} active={active} currentRootActionId={rootActionId ?? ''} />;
}

const renderCommandResult: ComponentProps<typeof KBarResults>['onRender'] = ({ item, active }) =>
  typeof item === 'string' ? (
    <div className='text-muted-foreground px-4 pt-3 pb-1 text-xs font-medium tracking-wider uppercase'>
      {item}
    </div>
  ) : (
    <CommandResultItem action={item} active={active} />
  );

export default function RenderResults() {
  const { results } = useMatches();
  const { t } = useI18n();

  if (!results.length) {
    return (
      <div className='text-muted-foreground flex h-full items-center justify-center px-4 text-center text-sm'>
        {t('common.noResults')}
      </div>
    );
  }

  return <KBarResults items={results} onRender={renderCommandResult} />;
}
