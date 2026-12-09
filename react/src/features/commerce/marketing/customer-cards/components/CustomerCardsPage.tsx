'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { getCustomerCards } from '@services/api/marketing/customer-cards/customerCardApi';
import { getListColumnId } from '@shared/hooks/useDataTable';
import { useServerList } from '@shared/hooks/useServerList';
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
  assignCustomerCard,
  createCustomerCard,
  deleteCustomerCard,
  getCustomerCardAssignmentOptions,
  getCustomerCard
} from '@services/api/marketing/customer-cards/customerCardApi';
import type {
  CustomerCardAssignInput,
  CustomerCardInput,
  CustomerCardRecord
} from '@services/api/marketing/customer-cards/customerCardTypes';
import { CustomerCardFormDialog } from './CustomerCardFormDialog';
import { CustomerCardAssignDialog } from './CustomerCardAssignDialog';
import { MarketingCardDetailDialog } from '../../components/MarketingCardDetailDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function CustomerCardsPage() {
  const { locale, t } = useI18n();
  const { access, can } = useAccess();
  const [formOpen, setFormOpen] = useState(false);
  const canCreate = can('customer_card_create_edit.create');
  const canViewDetails = can('customer_card_detail.view');
  const canSearch = can('customer_cards.search');
  const [detail, setDetail] = useState<CustomerCardRecord | null>(null);
  const [assigning, setAssigning] = useState<CustomerCardRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const canAssign =
    can('customers.view') && can('customer_card_create_edit.fields.customer_id.update');
  const actionOptions = useQuery({
    queryKey: [
      'marketing-card-assign-options',
      access.branch_id,
      assigning?.id,
      access.permissions
    ],
    queryFn: ({ signal }) => getCustomerCardAssignmentOptions(assigning!.id, signal),
    enabled: canAssign && assigning !== null,
    retry: false
  });

  async function save(values: CustomerCardInput) {
    await createCustomerCard(values);
    void list.refresh().catch(() => undefined);
    setFormOpen(false);
    toast.success(t('marketing.cards.created'));
  }

  async function openDetails(item: CustomerCardRecord) {
    try {
      setDetail(await getCustomerCard(item.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('product.loadError'));
    }
  }

  async function assign(values: CustomerCardAssignInput) {
    if (!assigning) return;
    setSaving(true);
    try {
      await assignCustomerCard(assigning.id, values);
      void list.refresh().catch(() => undefined);
      setAssigning(null);
      toast.success(t('marketing.cards.assign.success'));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: CustomerCardRecord) {
    if (!window.confirm(t('marketing.cards.deleteConfirm', { barcode: item.barcode }))) return;
    try {
      await deleteCustomerCard(item.id);
      void list.refresh().catch(() => undefined);
      toast.success(t('marketing.cards.deleted'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('marketing.cards.deleteError'));
    }
  }

  const visibleColumns = new Set([
    can('customer_cards.fields.row_index.view') && 'id',
    can('customer_cards.fields.barcode.view') && 'barcode',
    can('customer_cards.fields.balance.view') && 'currentDebt',
    can('customer_cards.fields.status.view') && 'status',
    can('customer_cards.fields.action.view') && 'actions',
    (can('customer_cards.fields.customer_identity.view') ||
      can('customer_cards.fields.display_name.view') ||
      can('customer_cards.fields.name.view')) &&
      'name',
    (can('customer_cards.fields.bonus_method.view') ||
      can('customer_cards.fields.bonus_percent.view')) &&
      'bonusMethod'
  ]);
  const columns = getCustomerCardColumns(
    t,
    canSearch,
    can('customer_cards.fields.name.view'),
    canViewDetails ? openDetails : undefined,
    canAssign ? setAssigning : undefined,
    remove
  ).filter((column) => {
    const id = getListColumnId(column);
    return id !== undefined && visibleColumns.has(id);
  });
  const showRows = columns.length > 0;
  const list = useServerList(['customer-cards'], columns, getCustomerCards, (data) => data.total, {
    enabled: showRows
  });

  return (
    <PageContainer pageTitle={t('marketing.customerCards.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<CustomerCardRecord, { onCreate: () => void }>
          ariaLabel={t('marketing.customerCards.title')}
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
          actionComponent={canCreate ? CustomerCardActions : undefined}
          actionProps={{ onCreate: () => setFormOpen(true) }}
        />
      </div>
      {canCreate && formOpen ? (
        <CustomerCardFormDialog
          open={formOpen}
          canEditBarcode={can('customer_card_create_edit.fields.barcode.update')}
          canEditNote={can('customer_card_create_edit.fields.notes.update')}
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
          title={t('marketing.customerCards.title')}
          description={t('marketing.details', { label: detail.barcode })}
          closeLabel={t('common.close')}
          fields={[
            { label: 'ID', value: detail.id },
            { label: t('marketing.cards.field.name'), value: detail.name },
            { label: t('marketing.cards.field.barcode'), value: detail.barcode || undefined },
            {
              label: t('marketing.cards.field.currentDebt'),
              value:
                detail.currentDebt === undefined
                  ? undefined
                  : formatCurrency(locale, detail.currentDebt)
            },
            {
              label: t('marketing.cards.field.bonusMethod'),
              value:
                detail.bonusMethod === undefined
                  ? undefined
                  : t(
                      detail.bonusMethod === 2
                        ? 'marketing.cards.assign.tiered'
                        : 'marketing.cards.assign.fixed'
                    )
            },
            { label: t('customer.field.phone'), value: detail.phone },
            { label: t('customer.field.email'), value: detail.email },
            { label: t('customer.field.status'), value: detail.status },
            { label: t('marketing.cards.field.note'), value: detail.note }
          ]}
        />
      ) : null}
      {canAssign && assigning && !actionOptions.data ? (
        <MarketingCardDetailDialog
          open
          onOpenChange={(open) => {
            if (!open) setAssigning(null);
          }}
          title={t('marketing.cards.assign.title')}
          description={assigning.barcode}
          fields={[]}
          status={t('common.loading')}
          error={actionOptions.error?.message}
          closeLabel={t('common.close')}
        />
      ) : null}
      {canAssign && assigning && actionOptions.data ? (
        <CustomerCardAssignDialog
          defaults={actionOptions.data}
          open
          card={assigning}
          saving={saving}
          onOpenChange={(open) => {
            if (!open) setAssigning(null);
          }}
          onAssign={assign}
        />
      ) : null}
    </PageContainer>
  );
}

function getCustomerCardColumns(
  t: Translate,
  canSearch: boolean,
  canSortName: boolean,
  onView: ((item: CustomerCardRecord) => void) | undefined,
  onAssign: ((item: CustomerCardRecord) => void) | undefined,
  onDelete: (item: CustomerCardRecord) => void
): ColumnDef<DataTableFeatures, CustomerCardRecord>[] {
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
      accessorKey: 'name',
      enableSorting: canSortName,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.name')} />
      ),
      meta: { label: t('marketing.cards.field.name') },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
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
      accessorKey: 'currentDebt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.currentDebt')} />
      ),
      meta: { label: t('marketing.cards.field.currentDebt') },
      cell: ({ cell }) => <CustomerCardCurrency value={cell.getValue<number>()} />
    },
    {
      accessorKey: 'bonusMethod',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.bonusMethod')} />
      ),
      meta: { label: t('marketing.cards.field.bonusMethod') },
      cell: ({ row }) => {
        const { bonusMethod, bonusPercent } = row.original;
        if (bonusMethod === 2) return t('marketing.cards.assign.tiered');
        if (bonusMethod === 1 && bonusPercent !== undefined) return bonusPercent + '%';
        return null;
      }
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) => <CustomerCardStatusBadge status={row.original.status} />
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <CustomerCardRowActions
          item={row.original}
          onView={onView}
          onAssign={onAssign}
          onDelete={onDelete}
        />
      )
    }
  ];
}

function CustomerCardCurrency({ value }: { value: number | undefined }) {
  const { locale } = useI18n();
  return value === undefined ? null : (
    <span className='tabular-nums'>{formatCurrency(locale, value)}</span>
  );
}

function CustomerCardStatusBadge({ status }: { status: CustomerCardRecord['status'] }) {
  const { t } = useI18n();
  if (status === undefined) return null;
  return (
    <Badge variant={status === 'active' ? 'default' : 'secondary'}>
      {t(status === 'active' ? 'customer.status.active' : 'customer.status.inactive')}
    </Badge>
  );
}

function CustomerCardRowActions({
  item,
  onView,
  onAssign,
  onDelete
}: {
  item: CustomerCardRecord;
  onView?: (item: CustomerCardRecord) => void;
  onAssign?: (item: CustomerCardRecord) => void;
  onDelete: (item: CustomerCardRecord) => void;
}) {
  const { t } = useI18n();
  if (
    !(onView && item.abilities.view) &&
    !(item.abilities.assign && onAssign) &&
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
        {item.abilities.assign && onAssign ? (
          <DropdownMenuItem onClick={() => onAssign(item)}>
            <Icons.account className='mr-2 size-4' />
            {t('marketing.cards.assign.action')}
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

function CustomerCardActions({ onCreate }: { onCreate: () => void }) {
  const { t } = useI18n();
  return (
    <DataTableActionGroup>
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {t('marketing.customerCards.add')}
      </Button>
    </DataTableActionGroup>
  );
}
