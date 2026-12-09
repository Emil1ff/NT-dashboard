'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { useAccess } from '@core/access/AccessProvider';
import { unitCatalogAccess } from '@core/access/accessConfig';
import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@shared/components/ui/AlertDialog';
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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { useAppForm } from '@shared/lib/form';
import {
  deleteCatalogUnit,
  getCatalogUnits,
  saveCatalogUnit
} from '@services/api/catalog/catalogApi';
import type { CatalogUnit, CatalogUnitKind } from '@services/api/catalog/catalogTypes';
import { createCatalogUnitSchema, type CatalogUnitFormValues } from '../schemas/catalogUnitSchema';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

const unitCopy: Record<
  CatalogUnitKind,
  { title: TranslationKey; singular: TranslationKey; field: TranslationKey }
> = {
  weight: {
    title: 'catalog.units.weight.title',
    singular: 'catalog.units.weight.singular',
    field: 'catalog.units.weight.name'
  },
  measurement: {
    title: 'catalog.units.measurement.title',
    singular: 'catalog.units.measurement.singular',
    field: 'catalog.units.measurement.name'
  }
};

export function CatalogUnitsPage({ kind }: { kind: CatalogUnitKind }) {
  const { t } = useI18n();
  const { can } = useAccess();
  const [editing, setEditing] = useState<CatalogUnit | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const { list: listModule, form: formModule } = unitCatalogAccess[kind];
  const canWriteName = can(`${formModule}.fields.name.update`);
  const canCreate = can(`${formModule}.create`) && canWriteName;
  const canEdit = can(`${formModule}.update`) && canWriteName;
  const canDelete = can(`${listModule}.delete`);
  const canSeeActions = can(`${listModule}.fields.action.view`) && (canEdit || canDelete);
  const canSearch = can(`${listModule}.search`);
  const canRefresh = can(`${listModule}.reload`);
  const visibleColumns = new Set([
    can(`${listModule}.fields.row_index.view`) && 'id',
    can(`${listModule}.fields.name.view`) && 'name',
    canSeeActions && 'actions'
  ]);

  async function save(name: string) {
    await saveCatalogUnit(kind, { name }, editing?.id);
    void list.refresh().catch(() => undefined);
    setFormOpen(false);
    setEditing(null);
    toast.success(t(editing ? 'catalog.updated' : 'catalog.created'));
  }

  async function remove(id: number) {
    await deleteCatalogUnit(kind, id);
    void list.refresh().catch(() => undefined);
    toast.success(t('catalog.deleted'));
  }

  async function refresh() {
    await list.refresh();
    toast.success(t('catalog.refreshed'));
  }

  const columns = getUnitColumns(
    t,
    kind,
    canSearch,
    canEdit
      ? (item) => {
          setEditing(item);
          setFormOpen(true);
        }
      : undefined,
    canDelete ? remove : undefined
  ).filter((column) =>
    visibleColumns.has('accessorKey' in column ? column.accessorKey : (column.id ?? ''))
  );
  const showRows = columns.length > 0;

  const list = useServerList(
    ['catalog-units', kind],
    columns,
    (options) => getCatalogUnits(kind, options),
    (page) => page.total,
    { enabled: showRows }
  );

  return (
    <PageContainer pageTitle={t(unitCopy[kind].title)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<CatalogUnit, Omit<UnitTableActionsProps, 'table'>>
          key={kind}
          ariaLabel={t(unitCopy[kind].title)}
          fillRows
          showRows={showRows}
          loading={list.loading}
          error={list.error}
          onRetry={canRefresh ? () => void list.refresh().catch(() => undefined) : undefined}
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
          actionComponent={UnitTableActions}
          actionProps={{
            onCreate: canCreate
              ? () => {
                  setEditing(null);
                  setFormOpen(true);
                }
              : undefined,
            onRefresh: canRefresh && showRows ? refresh : undefined
          }}
        />
      </div>
      {formOpen && (editing ? canEdit : canCreate) ? (
        <UnitFormDialog
          key={`${kind}-${editing?.id ?? 'create'}`}
          kind={kind}
          record={editing}
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open);
            if (!open) setEditing(null);
          }}
          onSave={save}
        />
      ) : null}
    </PageContainer>
  );
}

function getUnitColumns(
  t: Translate,
  kind: CatalogUnitKind,
  canSearch: boolean,
  onEdit?: (item: CatalogUnit) => void,
  onDelete?: (id: number) => void
): ColumnDef<DataTableFeatures, CatalogUnit>[] {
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
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t(unitCopy[kind].field)} />
      ),
      enableColumnFilter: canSearch,
      meta: {
        label: t(unitCopy[kind].field),
        placeholder: t('catalog.search'),
        variant: 'text',
        icon: Icons.search
      },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => <UnitRowActions item={row.original} onEdit={onEdit} onDelete={onDelete} />
    }
  ];
}

function UnitRowActions({
  item,
  onEdit,
  onDelete
}: {
  item: CatalogUnit;
  onEdit?: (item: CatalogUnit) => void;
  onDelete?: (id: number) => void;
}) {
  const { t } = useI18n();
  const [deleteOpen, setDeleteOpen] = useState(false);
  return (
    <>
      {onDelete ? (
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('catalog.delete.title')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('catalog.delete.description', { name: item.name })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
              <AlertDialogAction variant='destructive' onClick={() => onDelete(item.id)}>
                {t('customer.actions.delete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis className='size-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          {onEdit ? (
            <DropdownMenuItem onClick={() => onEdit(item)}>
              <Icons.edit className='mr-2 size-4' />
              {t('customer.actions.edit')}
            </DropdownMenuItem>
          ) : null}
          {onDelete ? (
            <DropdownMenuItem variant='destructive' onClick={() => setDeleteOpen(true)}>
              <Icons.trash className='mr-2 size-4' />
              {t('customer.actions.delete')}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

interface UnitTableActionsProps {
  table: ReactTable<DataTableFeatures, CatalogUnit, unknown>;
  onCreate?: () => void;
  onRefresh?: () => void;
}

function UnitTableActions({ onCreate, onRefresh }: UnitTableActionsProps) {
  const { t } = useI18n();
  return (
    <DataTableActionGroup>
      {onCreate ? (
        <Button onClick={onCreate}>
          <Icons.add data-icon='inline-start' />
          {t('warehouse.add')}
        </Button>
      ) : null}
      {onRefresh ? (
        <Button variant='outline' onClick={onRefresh}>
          <Icons.refresh data-icon='inline-start' />
          {t('customer.toolbar.refresh')}
        </Button>
      ) : null}
    </DataTableActionGroup>
  );
}

function UnitFormDialog({
  kind,
  record,
  open,
  onOpenChange,
  onSave
}: {
  kind: CatalogUnitKind;
  record: CatalogUnit | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (name: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const defaultValues: CatalogUnitFormValues = { name: record?.name ?? '' };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createCatalogUnitSchema(t) },
    onSubmit: async ({ value }) => {
      try {
        await onSave(value.name);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : t('common.error'));
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(record ? 'catalog.form.editTitle' : 'catalog.form.createTitle', {
              entity: t(unitCopy[kind].singular)
            })}
          </DialogTitle>
          <DialogDescription>{t('catalog.form.description')}</DialogDescription>
        </DialogHeader>
        <form
          id='catalog-unit-form'
          className='px-6 py-5'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          <form.AppField
            name='name'
            children={(field) => (
              <field.TextField label={t(unitCopy[kind].field)} autoFocus required />
            )}
          />
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='catalog-unit-form'>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
