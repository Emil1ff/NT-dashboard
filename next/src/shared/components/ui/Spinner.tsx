'use client';

import { cn } from '@shared/lib/utils';
import { IconLoader } from '@tabler/icons-react';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

function Spinner({ className, ...props }: React.ComponentProps<'svg'>) {
  const { t } = useSharedI18n();
  return (
    <IconLoader
      data-slot='spinner'
      role='status'
      aria-label={t('common.loading')}
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  );
}

export { Spinner };
