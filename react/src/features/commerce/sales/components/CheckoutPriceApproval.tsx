'use client';

import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@core/i18n/I18nProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { useAppForm } from '@shared/lib/form';
import { getSalePriceApproval } from '@services/api/sales/salesApi';
import { PosApiError } from '@services/api/pos/posClient';
import { priceApprovalReasonSchema } from '../schemas/priceApprovalSchema';

export function CheckoutPriceApproval({
  approvalId,
  canRequest,
  saving,
  onRequest
}: {
  approvalId?: number;
  canRequest: boolean;
  saving: boolean;
  onRequest: (reason: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const query = useQuery({
    queryKey: ['checkout-price-approval', selectedBranch.id, approvalId],
    queryFn: ({ signal }) => getSalePriceApproval(approvalId ?? 0, signal),
    enabled: Boolean(approvalId),
    retry: false,
    refetchInterval: ({ state }) => {
      if (state.error instanceof PosApiError && [401, 403, 404].includes(state.error.statusCode)) {
        return false;
      }
      return !state.data || state.data.status === 'pending' ? 5000 : false;
    }
  });
  const form = useAppForm({
    defaultValues: { reason: '' },
    validators: { onSubmit: priceApprovalReasonSchema },
    onSubmit: async ({ value }) => onRequest(value.reason.trim())
  });
  return (
    <section className='space-y-3 rounded-lg border bg-muted/30 p-3'>
      <h3 className='font-semibold'>{t('sales.approval.title')}</h3>
      {approvalId && query.data && (
        <div className='space-y-2 text-sm'>
          <Badge variant={query.data.status === 'approved' ? 'default' : 'secondary'}>
            {t(
              ('sales.approval.status.' +
                query.data.status) as `sales.approval.status.${typeof query.data.status}`
            )}
          </Badge>
          {query.data.decision_note && <p>{query.data.decision_note}</p>}
          {query.data.status === 'approved' && (
            <p className='text-muted-foreground'>{t('sales.approval.ready')}</p>
          )}
        </div>
      )}
      {approvalId && query.isPending && (
        <p role='status' className='text-sm'>
          {t('common.loading')}
        </p>
      )}
      {query.error && (
        <p role='alert' className='text-sm text-destructive'>
          {query.error.message}
        </p>
      )}
      {canRequest && (
        <form
          className='space-y-2'
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <form.AppField
            name='reason'
            children={(field) => (
              <field.TextareaField
                label={t('sales.approval.reason')}
                rows={2}
                maxLength={1000}
                required
              />
            )}
          />
          <Button type='submit' variant='outline' disabled={saving}>
            {t('sales.approval.request')}
          </Button>
        </form>
      )}
    </section>
  );
}
