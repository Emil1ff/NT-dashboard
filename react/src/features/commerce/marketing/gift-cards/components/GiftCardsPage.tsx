'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { getGiftCards } from '@services/api/marketing/gift-cards/giftCardApi';
import { getListColumnId } from '@shared/hooks/useDataTable';
import { useServerList } from '@shared/hooks/useServerList';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  createGiftCard,
  deleteGiftCard,
  getGiftCardIssueOptions,
  getGiftCard,
  issueGiftCard
} from '@services/api/marketing/gift-cards/giftCardApi';
import type {
  GiftCardInput,
  GiftCardIssueInput,
  GiftCardRecord
} from '@services/api/marketing/gift-cards/giftCardTypes';
import { GiftCardFormDialog } from './GiftCardFormDialog';
import { GiftCardIssueDialog } from './GiftCardIssueDialog';
import { MarketingCardDetailDialog } from '../../components/MarketingCardDetailDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function GiftCardsPage() {
  const { locale, t } = useI18n();
  const { access, can } = useAccess();
  const [formOpen, setFormOpen] = useState(false);
  const canCreate = can('gift_card_create_edit.create');
  const canViewDetails = can('gift_card_detail.view');
  const canSearch = can('gift_cards.search');
  const [detail, setDetail] = useState<GiftCardRecord | null>(null);
  const [issuing, setIssuing] = useState<GiftCardRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const canIssue =
    can('gift_card_create_edit.fields.issue_amount.update') &&
    can('gift_card_create_edit.fields.payment_type.update');
  const actionOptions = useQuery({
    queryKey: ['marketing-card-issue-options', access.branch_id, issuing?.id, access.permissions],
    queryFn: ({ signal }) => getGiftCardIssueOptions(issuing!.id, signal),
    enabled: canIssue && issuing !== null,
    retry: false
  });

  async function save(values: GiftCardInput) {
    await createGiftCard(values);
    void list.refresh().catch(() => undefined);
    setFormOpen(false);
    toast.success(t('marketing.cards.created'));
  }

  async function openDetails(item: GiftCardRecord) {
    try {
      setDetail(await getGiftCard(item.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('product.loadError'));
    }
  }

  async function issue(values: GiftCardIssueInput) {
    if (!issuing) return;
    setSaving(true);
    try {
      await issueGiftCard(issuing.id, values);
      void list.refresh().catch(() => undefined);
      setIssuing(null);
      toast.success(t('marketing.cards.issue.success'));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: GiftCardRecord) {
    if (!window.confirm(t('marketing.cards.deleteConfirm', { barcode: item.barcode }))) return;
    try {
      await deleteGiftCard(item.id);
      void list.refresh().catch(() => undefined);
      toast.success(t('marketing.cards.deleted'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('marketing.cards.deleteError'));
    }
  }

  const visibleColumns = new Set([
    can('gift_cards.fields.row_index.view') && 'id',
    can('gift_cards.fields.barcode.view') && 'barcode',
    can('gift_cards.fields.initial_amount.view') && 'initialAmount',
    can('gift_cards.fields.balance.view') && 'currentDebt',
    can('gift_cards.fields.status.view') && 'status',
    can('gift_cards.fields.action.view') && 'actions'
  ]);
  const columns = getGiftCardColumns(
    t,
    canSearch,
    canViewDetails ? openDetails : undefined,
    canIssue ? setIssuing : undefined,
    remove
  ).filter((column) => {
    const id = getListColumnId(column);
    return id !== undefined && visibleColumns.has(id);
  });
  const showRows = columns.length > 0;
  const list = useServerList(['gift-cards'], columns, getGiftCards, (data) => data.total, {
    enabled: showRows
  });

  return (
    <PageContainer pageTitle={t('marketing.giftCards.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<GiftCardRecord, { onCreate: () => void }>
          ariaLabel={t('marketing.giftCards.title')}
          fillRows
          showRows={showRows}
          loading={list.loading}
          error={list.error}
          onRetry={() => void list.refresh().catch(() => undefined)}
          options={{
            data: list.data?.items ?? [],
            columns,
            mode: 'server',
            pageCount: list.pageCount,
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={canCreate ? GiftCardActions : undefined}
          actionProps={{ onCreate: () => setFormOpen(true) }}
        />
      </div>
      {canCreate && formOpen ? (
        <GiftCardFormDialog
          open={formOpen}
          canEditBarcode={can('gift_card_create_edit.fields.barcode.update')}
          canEditNote={can('gift_card_create_edit.fields.notes.update')}
          onOpenChange={setFormOpen}
          onSave={save}
        />
      ) : null}
      {canViewDetails && detail ? (
        <MarketingCardDetailDialog
          open
          onOpenChange={(open) => {
            if (!open) setDetail(null);
          }}
          title={t('marketing.giftCards.title')}
          description={t('marketing.details', { label: detail.barcode })}
          closeLabel={t('common.close')}
          fields={[
            { label: 'ID', value: detail.id },
            { label: t('marketing.cards.field.barcode'), value: detail.barcode || undefined },
            {
              label: t('marketing.cards.field.initialAmount'),
              value:
                detail.initialAmount === undefined
                  ? undefined
                  : formatCurrency(locale, detail.initialAmount)
            },
            {
              label: t('marketing.cards.field.currentDebt'),
              value:
                detail.currentDebt === undefined
                  ? undefined
                  : formatCurrency(locale, detail.currentDebt)
            },
            { label: t('marketing.cards.field.name'), value: detail.name },
            { label: t('customer.field.phone'), value: detail.phone },
            { label: t('customer.field.email'), value: detail.email },
            { label: t('customer.field.status'), value: detail.status },
            { label: t('marketing.cards.field.note'), value: detail.note }
          ]}
        />
      ) : null}
      {canIssue && issuing && !actionOptions.data ? (
        <MarketingCardDetailDialog
          open
          onOpenChange={(open) => {
            if (!open) setIssuing(null);
          }}
          title={t('marketing.cards.issue.title')}
          description={issuing.barcode}
          fields={[]}
          status={t('common.loading')}
          error={actionOptions.error?.message}
          closeLabel={t('common.close')}
        />
      ) : null}
      {canIssue && issuing && actionOptions.data ? (
        <GiftCardIssueDialog
          defaults={actionOptions.data}
          open
          card={issuing}
          saving={saving}
          onOpenChange={(open) => {
            if (!open) setIssuing(null);
          }}
          onIssue={issue}
        />
      ) : null}
    </PageContainer>
  );
}

function GiftCardActions({ onCreate }: { onCreate: () => void }) {
  const { t } = useI18n();
  return (
    <DataTableActionGroup>
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {t('marketing.giftCards.add')}
      </Button>
    </DataTableActionGroup>
  );
}

function getGiftCardColumns(
  t: Translate,
  canSearch: boolean,
  onView: ((item: GiftCardRecord) => void) | undefined,
  onIssue: ((item: GiftCardRecord) => void) | undefined,
  onDelete: (item: GiftCardRecord) => void
): ColumnDef<DataTableFeatures, GiftCardRecord>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' },
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    {
      accessorKey: 'barcode',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.barcode')} />
      ),
      enableColumnFilter: canSearch,
      meta: {
        label: t('marketing.cards.field.barcode'),
        placeholder: t('marketing.cards.search'),
        variant: 'text',
        icon: Icons.barcode
      },
      cell: ({ cell }) => <span className='font-mono text-xs'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'initialAmount',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.initialAmount')} />
      ),
      meta: { label: t('marketing.cards.field.initialAmount') },
      cell: ({ cell }) => <GiftCardCurrency value={cell.getValue<number>()} />
    },
    {
      accessorKey: 'currentDebt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.currentDebt')} />
      ),
      meta: { label: t('marketing.cards.field.currentDebt') },
      cell: ({ cell }) => <GiftCardCurrency value={cell.getValue<number>()} />
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) => <GiftCardStatusBadge status={row.original.status} />
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <GiftCardRowActions
          item={row.original}
          onView={onView}
          onIssue={onIssue}
          onDelete={onDelete}
        />
      )
    }
  ];
}

function GiftCardCurrency({ value }: { value: number | undefined }) {
  const { locale } = useI18n();
  return value === undefined ? null : (
    <span className='tabular-nums'>{formatCurrency(locale, value)}</span>
  );
}

function GiftCardStatusBadge({ status }: { status: GiftCardRecord['status'] }) {
  const { t } = useI18n();
  if (status === undefined) return null;
  return (
    <Badge variant={status === 'active' ? 'default' : 'secondary'}>
      {t(status === 'active' ? 'customer.status.active' : 'customer.status.inactive')}
    </Badge>
  );
}

function GiftCardRowActions({
  item,
  onView,
  onIssue,
  onDelete
}: {
  item: GiftCardRecord;
  onView?: (item: GiftCardRecord) => void;
  onIssue?: (item: GiftCardRecord) => void;
  onDelete: (item: GiftCardRecord) => void;
}) {
  const { t } = useI18n();
  if (
    !(onView && item.abilities.view) &&
    !(item.abilities.issue && onIssue) &&
    !item.abilities.delete
  )
    return null;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
        </DropdownMenuGroup>
        {onView && item.abilities.view ? (
          <DropdownMenuItem onClick={() => onView(item)}>
            <Icons.eye className='mr-2 size-4' />
            {t('customer.actions.view')}
          </DropdownMenuItem>
        ) : null}
        {item.abilities.issue && onIssue ? (
          <DropdownMenuItem onClick={() => onIssue(item)}>
            <Icons.billing className='mr-2 size-4' />
            {t('marketing.cards.issue.action')}
          </DropdownMenuItem>
        ) : null}
        {item.abilities.delete ? (
          <DropdownMenuItem variant='destructive' onClick={() => onDelete(item)}>
            <Icons.trash className='mr-2 size-4' />
            {t('customer.actions.delete')}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
