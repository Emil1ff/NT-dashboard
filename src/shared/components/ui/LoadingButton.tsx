'use client';

import * as React from 'react';
import { Button } from '@shared/components/ui/Button';
import { Spinner } from '@shared/components/ui/Spinner';
import { cn } from '@shared/lib/utils';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

export interface LoadingButtonProps extends Omit<React.ComponentProps<typeof Button>, 'className'> {
  /** When true, overlays a spinner and disables the button. */
  loading?: boolean;
  /** Polite screen-reader announcement while loading. */
  loadingLabel?: string;
  className?: string;
}

/**
 * A `Button` with a built-in loading state. The spinner is overlaid on top of
 * the label, which stays in layout (`opacity-0`) while loading — so toggling
 * `loading` never changes the button's size and there's no layout shift.
 * Inherits every Button `variant` / `size` and the theme tokens.
 */
export function LoadingButton({
  loading = false,
  loadingLabel,
  disabled,
  className,
  children,
  ...props
}: LoadingButtonProps) {
  const { t } = useSharedI18n();
  const gap = props.size === 'sm' || props.size === 'xs' ? 'gap-1' : 'gap-1.5';
  return (
    <>
      <Button
        {...props}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn('relative', loading && 'disabled:opacity-100', className)}
      >
        {loading && <Spinner aria-hidden className='absolute inset-0 m-auto' />}
        <span className={cn('inline-flex items-center', gap, loading && 'opacity-0')}>
          {children}
        </span>
      </Button>
      <span role='status' aria-live='polite' className='sr-only'>
        {loading ? (loadingLabel ?? t('common.loading')) : ''}
      </span>
    </>
  );
}
