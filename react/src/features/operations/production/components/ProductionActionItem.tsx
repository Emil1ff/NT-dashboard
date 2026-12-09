'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { runProductionAction } from '@services/api/production/productionApi';
import type { ProductionAction } from '@services/api/production/productionTypes';

const actions = {
  batches: {
    start: 'production_integration.batches.start',
    pause: 'production_integration.production_batches.pause',
    resume: 'production_integration.production_batches.resume',
    finish: 'production_integration.production_batches.finish',
    cancel: 'production_integration.production_batches.cancel'
  },
  'stock-receipts': {
    confirm: 'production_integration.stock_receipts.confirm',
    reject: 'production_integration.stock_receipts.reject',
    reverse: 'production_integration.stock_receipts.reverse'
  }
} as const;

type ConfirmationProps = {
  kind: Parameters<typeof runProductionAction>[0];
  id: number;
  label: string;
  action: ProductionAction;
  onClose: () => void;
  onUpdated: () => void;
};

export function ProductionActionMenu({
  kind,
  id,
  label,
  onUpdated,
  onView
}: Omit<ConfirmationProps, 'kind' | 'action' | 'onClose'> & {
  kind: keyof typeof actions;
  onView?: () => void;
}) {
  const { can } = useAccess();
  const { t } = useI18n();
  const [selected, setSelected] = useState<ProductionAction>();
  const allowed = Object.entries(actions[kind]).filter(([, permission]) => can(permission));
  if (!allowed.length && !onView) return null;

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={
            <Button variant='outline' size='icon' aria-label={t('customer.actions.openMenu')} />
          }
        >
          <Icons.ellipsis className='size-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          {onView && (
            <DropdownMenuItem onClick={onView}>
              <Icons.eye data-icon='inline-start' />
              {t('customer.actions.view')}
            </DropdownMenuItem>
          )}
          {allowed.map(([action]) => (
            <DropdownMenuItem key={action} onClick={() => setSelected(action as ProductionAction)}>
              {t(`production.action.${action as ProductionAction}`)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {selected && (
        <ProductionActionConfirmation
          key={selected}
          kind={kind}
          id={id}
          label={label}
          action={selected}
          onClose={() => setSelected(undefined)}
          onUpdated={onUpdated}
        />
      )}
    </>
  );
}

export function ProductionActionConfirmation({
  kind,
  id,
  label,
  action,
  onClose,
  onUpdated
}: ConfirmationProps) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const title = t(`production.action.${action}`);

  async function submit() {
    setPending(true);
    setError('');
    try {
      const result = await runProductionAction(kind, id, action);
      onUpdated();
      onClose();
      if (result.syncStatus === 'outbound_failed') toast.error(t('production.action.syncFailed'));
      else toast.success(t('production.action.saved'));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{label || String(id)}</DialogDescription>
        </DialogHeader>
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
        <DialogFooter>
          <Button type='button' variant='outline' disabled={pending} onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type='button'
            variant={['cancel', 'reverse', 'reject'].includes(action) ? 'destructive' : 'default'}
            disabled={pending}
            onClick={() => void submit()}
          >
            {pending ? t('common.loading') : title}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
