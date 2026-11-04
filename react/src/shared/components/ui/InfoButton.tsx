'use client';

import * as React from 'react';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import { useInfobar, type InfobarContent } from '@shared/components/ui/Infobar';
import { cn } from '@shared/lib/utils';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

interface InfoButtonProps extends Omit<React.ComponentProps<typeof Button>, 'content'> {
  content: InfobarContent;
  variant?: 'default' | 'ghost' | 'outline' | 'secondary' | 'destructive' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function InfoButton({
  content,
  className,
  variant = 'ghost',
  size = 'icon',
  ...props
}: InfoButtonProps) {
  const { setContent, setOpen } = useInfobar();
  const { t } = useSharedI18n();

  // Set content on mount so the infobar has it ready, but don't force it open
  const onMount = React.useEffectEvent(() => setContent(content));

  React.useEffect(() => {
    onMount();
  }, []);

  const handleClick: React.ComponentProps<typeof Button>['onClick'] = (e) => {
    setContent(content);
    setOpen(true);
    props.onClick?.(e);
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={cn('shrink-0', className)}
      onClick={handleClick}
      aria-label={t('common.showInformation')}
      {...props}
    >
      <Icons.info className='h-4 w-4' />
      <span className='sr-only'>{t('common.showInformation')}</span>
    </Button>
  );
}
