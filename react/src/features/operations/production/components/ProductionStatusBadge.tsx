'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
import { Badge } from '@shared/components/ui/Badge';

const statuses = new Set([
  'active',
  'completed',
  'draft',
  'planned',
  'start_requested',
  'confirm_requested',
  'pause_requested',
  'resume_requested',
  'finish_requested',
  'cancel_requested',
  'outbound_pending',
  'outbound_failed',
  'synced',
  'confirmed',
  'rejected',
  'reversed'
]);

export function ProductionStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  if (!status) return null;
  const label = statuses.has(status)
    ? t(('production.status.' + status) as TranslationKey)
    : status;
  return (
    <Badge variant={status === 'outbound_failed' ? 'destructive' : 'secondary'}>{label}</Badge>
  );
}
