'use client';

import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { ApiRecordDetailDialog } from '@shared/components/ApiRecordDetailDialog';
import {
  DocumentEditorDialog,
  documentEditorFieldLabel
} from '@shared/components/DocumentEditorDialog';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import {
  getPurchaseDetail,
  getPurchaseEditor,
  lookupPurchaseEditorChoices,
  lookupPurchaseEditorProducts,
  updatePurchaseEditor
} from '@services/api/purchase/purchaseApi';
import type {
  PurchaseDocumentAction,
  PurchasePageKind,
  PurchaseRecord
} from '@services/api/purchase/purchaseTypes';
import { purchaseActionLabels, PurchaseWorkflowDialog } from './PurchaseWorkflowDialog';

export function PurchaseDetailAction({
  item,
  kind,
  onChanged
}: {
  item: PurchaseRecord;
  kind: PurchasePageKind;
  onChanged?: () => void;
}) {
  const { t } = useI18n();
  const { can } = useAccess();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<unknown>(item);
  const [action, setAction] = useState<PurchaseDocumentAction | null>(null);
  const [editing, setEditing] = useState(false);
  const canView =
    kind === 'receipts'
      ? can('purchase_receive_detail.view')
      : kind === 'returns' && can('purchase_return_detail.view');
  const actions = item.actions ?? (canView ? (['view'] as const) : []);

  async function showDetail() {
    setOpen(true);
    setLoading(true);
    setError('');
    try {
      setDetail(await getPurchaseDetail(kind, item.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }

  if (!actions.length) return null;

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis className='size-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          {actions.map((key) => (
            <DropdownMenuItem
              key={key}
              onClick={() => {
                if (key === 'view') void showDetail();
                else if (key === 'edit') setEditing(true);
                else setAction(key);
              }}
            >
              {key === 'view' && <Icons.eye className='mr-2 size-4' />}
              {t(purchaseActionLabels[key])}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <ApiRecordDetailDialog
        open={open}
        onOpenChange={setOpen}
        title={t('purchase.details', { number: item.purchaseNumber })}
        record={detail}
        loading={loading}
        error={error}
      />
      {action && (
        <PurchaseWorkflowDialog
          item={item}
          action={action}
          onClose={() => setAction(null)}
          onChanged={() => onChanged?.()}
        />
      )}
      {editing && (
        <DocumentEditorDialog
          type='purchase'
          id={item.id}
          title={t('documentEditor.purchase')}
          description={t('purchase.details', { number: item.purchaseNumber || item.id })}
          label={(key) => documentEditorFieldLabel(t, key)}
          load={(signal) => getPurchaseEditor(item.id, signal)}
          lookup={(field, search, signal) =>
            lookupPurchaseEditorChoices(item.id, field, search, signal)
          }
          lookupProducts={(search, page, descending, signal) =>
            lookupPurchaseEditorProducts(item.id, search, page, descending, signal)
          }
          save={(patch) => updatePurchaseEditor(item.id, patch)}
          onClose={() => setEditing(false)}
          onSaved={() => onChanged?.()}
        />
      )}
    </>
  );
}
