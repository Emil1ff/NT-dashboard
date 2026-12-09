'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { useQuery } from '@tanstack/react-query';
import {
  productCatalogAccess,
  productCatalogFormFields,
  purchaseExportFormats
} from '@core/access/accessConfig';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons
} from '@shared/components/dataTable/DataTableActions';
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
import { Avatar, AvatarFallback } from '@shared/components/ui/Avatar';
import { Badge } from '@shared/components/ui/Badge';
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
  deleteProductCatalogEntity,
  getProductCatalog,
  importProductCatalog,
  saveProductCatalogEntity
} from '@services/api/productCatalog/productCatalogApi';
import type {
  ProductCatalogEntity,
  ProductCatalogInput,
  ProductCatalogKind
} from '@services/api/productCatalog/productCatalogTypes';
import {
  createProductCatalogSchema,
  type ProductCatalogFormValues
} from '../schemas/productCatalogSchema';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;
type CatalogFormInput = ProductCatalogInput & { image?: File };

const copy: Record<ProductCatalogKind, { title: TranslationKey; singular: TranslationKey }> = {
  categories: {
    title: 'product.catalog.categories.title',
    singular: 'product.catalog.categories.singular'
  },
  brands: { title: 'product.catalog.brands.title', singular: 'product.catalog.brands.singular' },
  manufacturers: {
    title: 'product.catalog.manufacturers.title',
    singular: 'product.catalog.manufacturers.singular'
  }
};

export function ProductCatalogPage({ kind }: { kind: ProductCatalogKind }) {
  const { t } = useI18n();
  const { can, access: sessionAccess } = useAccess();
  const access = productCatalogAccess[kind];
  const fields = new Set<(typeof productCatalogFormFields)[number] | 'parent_id'>(
    productCatalogFormFields.filter((field) => can(`${access.form}.fields.${field}.update`))
  );
  if (kind === 'categories' && can('product_category_create_edit.fields.parent_id.update')) {
    fields.add('parent_id');
  }
  const canCreate = can(`${access.form}.create`) && fields.has('name');
  const canUpdate = can(`${access.form}.update`) && fields.size > 0;
  const canDelete = can(`${access.module}.delete`);
  const canImport = can(access.importButton) && can(`${access.module}.import`);
  const canReload = can(access.reload);
  const allowedColumns = new Set(
    Object.entries(access.columns)
      .filter(([, key]) => can(key))
      .map(([id]) => id)
  );
  const canSeeRows = can(access.table) && allowedColumns.size > 0;
  const canSearch = canSeeRows && can(access.search);
  const exportFormats = canSeeRows
    ? purchaseExportFormats.filter((_, index) => can(access.exports[index]))
    : [];
  const [editing, setEditing] = useState<ProductCatalogEntity | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const parentOptions = useQuery({
    queryKey: ['catalog-parent-options', sessionAccess.branch_id],
    queryFn: ({ signal }) => getProductCatalog('categories', { perPage: 100, signal }),
    enabled: kind === 'categories' && formOpen && canSeeRows && fields.has('parent_id')
  });

  async function save(values: CatalogFormInput) {
    if (editing ? !canUpdate : !canCreate) return;
    try {
      await saveProductCatalogEntity(
        kind,
        {
          name: fields.has('name') ? values.name : undefined,
          description: fields.has('desc') ? values.description : undefined,
          parent:
            fields.has('parent_id') && (!editing || editing.parent !== values.parent)
              ? values.parent
              : undefined,
          status: fields.has('status') ? values.status : undefined,
          image: fields.has('image') ? values.image : undefined
        },
        editing?.id
      );
      void list.refresh().catch(() => undefined);
      setFormOpen(false);
      setEditing(null);
      toast.success(t(editing ? 'product.catalog.updated' : 'product.catalog.created'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    }
  }

  async function remove(id: number) {
    if (!canDelete) return;
    try {
      await deleteProductCatalogEntity(kind, id);
      void list.refresh().catch(() => undefined);
      toast.success(t('product.catalog.deleted'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    }
  }

  async function refresh() {
    if (!canReload) return;
    try {
      await list.refresh();
      toast.success(t('product.catalog.refreshed'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    }
  }

  async function importFile(file: File) {
    if (!canImport) return;
    try {
      await importProductCatalog(kind, file);
      void list.refresh().catch(() => undefined);
      toast.success(t('product.catalog.imported'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    }
  }

  const columns = getColumns(
    t,
    kind,
    canSearch,
    canUpdate
      ? (item) => {
          setEditing(item);
          setFormOpen(true);
        }
      : undefined,
    canDelete ? remove : undefined
  ).filter((column) => {
    const id = column.id ?? ('accessorKey' in column ? column.accessorKey : '');
    return (
      id === 'id' ||
      (canSeeRows && allowedColumns.has(String(id)) && (id !== 'actions' || canUpdate || canDelete))
    );
  });

  const list = useServerList(
    ['product-catalog', kind],
    columns,
    (options) => getProductCatalog(kind, options),
    (page) => page.total,
    { enabled: canSeeRows }
  );

  return (
    <PageContainer pageTitle={t(copy[kind].title)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<ProductCatalogEntity, Omit<CatalogActionsProps, 'table'>>
          key={kind}
          ariaLabel={t(copy[kind].title)}
          fillRows
          loading={list.loading}
          error={list.error}
          onRetry={() => void list.refresh().catch(() => undefined)}
          showRows={canSeeRows}
          showViewOptions={columns.some((column) => column.enableHiding !== false)}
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
          actionComponent={CatalogActions}
          actionProps={{
            kind,
            canCreate,
            canImport,
            canReload,
            exportFormats,
            allowedColumns,
            onCreate: () => {
              setEditing(null);
              setFormOpen(true);
            },
            onRefresh: refresh,
            onImport: importFile
          }}
        />
      </div>
      {formOpen && (editing ? canUpdate : canCreate) ? (
        <CatalogFormDialog
          key={editing?.id ?? 'create'}
          kind={kind}
          record={editing}
          open={formOpen}
          onOpenChange={setFormOpen}
          onSave={save}
          items={parentOptions.data?.items ?? list.data?.items ?? []}
          fields={fields}
        />
      ) : null}
    </PageContainer>
  );
}

function getColumns(
  t: Translate,
  kind: ProductCatalogKind,
  canSearch: boolean,
  onEdit?: (item: ProductCatalogEntity) => void,
  onDelete?: (id: number) => void
): ColumnDef<DataTableFeatures, ProductCatalogEntity>[] {
  const columns: ColumnDef<DataTableFeatures, ProductCatalogEntity>[] = [
    {
      accessorKey: 'id',
      header: 'ID',
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    {
      id: 'photo_url',
      header: t('product.field.image'),
      meta: { label: t('product.field.image') },
      cell: () => (
        <Avatar className='rounded-lg'>
          <AvatarFallback className='rounded-lg'>
            <Icons.inventory className='size-5' />
          </AvatarFallback>
        </Avatar>
      )
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.catalog.field.name')} />
      ),
      cell: ({ cell }) => <span className='min-w-48 font-medium'>{cell.getValue<string>()}</span>,
      enableColumnFilter: canSearch,
      meta: {
        label: t('product.catalog.field.name'),
        placeholder: t('product.catalog.search'),
        variant: 'text',
        icon: Icons.search
      }
    }
  ];
  if (kind === 'categories')
    columns.push({
      accessorKey: 'parent',
      header: t('product.catalog.field.parent'),
      meta: { label: t('product.catalog.field.parent') },
      cell: ({ cell }) => cell.getValue<string>() || '—'
    });
  columns.push(
    {
      accessorKey: 'description',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.field.description')} />
      ),
      meta: { label: t('product.field.description') },
      cell: ({ cell }) => <span className='block min-w-64'>{cell.getValue<string>() || '—'}</span>
    },
    {
      accessorKey: 'status',
      header: t('customer.field.status'),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'active' ? 'default' : 'secondary'}>
          {row.original.status === 'active'
            ? t('customer.status.active')
            : t('customer.status.inactive')}
        </Badge>
      )
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <CatalogRowActions item={row.original} onEdit={onEdit} onDelete={onDelete} />
      )
    }
  );
  return columns;
}

function CatalogRowActions({
  item,
  onEdit,
  onDelete
}: {
  item: ProductCatalogEntity;
  onEdit?: (item: ProductCatalogEntity) => void;
  onDelete?: (id: number) => void;
}) {
  const { t } = useI18n();
  const [deleteOpen, setDeleteOpen] = useState(false);
  return (
    <>
      {onDelete && (
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('product.catalog.delete.title')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('product.catalog.delete.description', { name: item.name })}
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
      )}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis className='size-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('warehouse.actions')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          {onEdit && (
            <DropdownMenuItem onClick={() => onEdit(item)}>
              <Icons.edit className='mr-2 size-4' />
              {t('customer.actions.edit')}
            </DropdownMenuItem>
          )}
          {onDelete && (
            <DropdownMenuItem variant='destructive' onClick={() => setDeleteOpen(true)}>
              <Icons.trash className='mr-2 size-4' />
              {t('customer.actions.delete')}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

interface CatalogActionsProps {
  table: ReactTable<DataTableFeatures, ProductCatalogEntity, unknown>;
  kind: ProductCatalogKind;
  onCreate: () => void;
  onRefresh: () => void;
  onImport: (file: File) => void;
  canCreate: boolean;
  canImport: boolean;
  canReload: boolean;
  exportFormats: Array<(typeof purchaseExportFormats)[number]>;
  allowedColumns: ReadonlySet<string>;
}
function CatalogActions({
  table,
  kind,
  onCreate,
  onRefresh,
  onImport,
  canCreate,
  canImport,
  canReload,
  exportFormats,
  allowedColumns
}: CatalogActionsProps) {
  const { locale, t } = useI18n();
  const inputId = `catalog-import-${kind}`;
  const exportColumns = (
    [
      ['name', 'product.catalog.field.name'],
      ['description', 'product.field.description'],
      ['status', 'customer.field.status']
    ] as const
  )
    .filter(([key]) => allowedColumns.has(key))
    .map(([key, label]) => ({
      label: t(label),
      getValue: (item: ProductCatalogEntity) => item[key]
    }));
  if (!canCreate && !canImport && !canReload && (!exportFormats.length || !exportColumns.length))
    return null;
  return (
    <DataTableActionGroup>
      {canCreate && (
        <Button onClick={onCreate}>
          <Icons.add data-icon='inline-start' />
          {t('warehouse.add')}
        </Button>
      )}
      {canImport && (
        <>
          <input
            id={inputId}
            hidden
            type='file'
            accept='.csv,.xlsx'
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onImport(file);
              event.target.value = '';
            }}
          />
          <Button variant='outline' onClick={() => document.getElementById(inputId)?.click()}>
            <Icons.upload data-icon='inline-start' />
            {t('product.management.action.import')}
          </Button>
        </>
      )}
      {exportFormats.length > 0 && exportColumns.length > 0 && (
        <DataTableExportButtons<ProductCatalogEntity>
          table={table}
          columns={exportColumns}
          formats={exportFormats}
          fileName={`product-${kind}`}
          title={t(copy[kind].title)}
          locale={locale}
          labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
          popupBlockedMessage={t('customer.export.popupBlocked')}
          pdfHintMessage={t('customer.export.pdfHint')}
        />
      )}
      {canReload && (
        <Button variant='outline' onClick={onRefresh}>
          <Icons.refresh data-icon='inline-start' />
          {t('customer.toolbar.refresh')}
        </Button>
      )}
    </DataTableActionGroup>
  );
}

function CatalogFormDialog({
  kind,
  record,
  open,
  onOpenChange,
  onSave,
  items,
  fields
}: {
  kind: ProductCatalogKind;
  record: ProductCatalogEntity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: CatalogFormInput) => void;
  items: ProductCatalogEntity[];
  fields: ReadonlySet<(typeof productCatalogFormFields)[number] | 'parent_id'>;
}) {
  const { t } = useI18n();
  const defaultValues: ProductCatalogFormValues = {
    name: record?.name ?? '',
    parent: record?.parent || 'none',
    description: record?.description ?? '',
    image: [],
    status: record?.status ?? 'active'
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createProductCatalogSchema(t, fields.has('name')) },
    onSubmit: ({ value }) =>
      onSave({
        name: value.name,
        parent: value.parent === 'none' ? '' : value.parent,
        description: value.description,
        status: value.status,
        imageName: value.image[0]?.name ?? record?.imageName ?? null,
        image: value.image[0]
      })
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-3xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(record ? 'product.catalog.form.editTitle' : 'product.catalog.form.title', {
              entity: t(copy[kind].singular)
            })}
          </DialogTitle>
          <DialogDescription>{t('product.catalog.form.description')}</DialogDescription>
        </DialogHeader>
        <form
          id='product-catalog-form'
          className='grid gap-4 px-6 py-5 md:grid-cols-2'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          {fields.has('name') && (
            <form.AppField
              name='name'
              children={(field) => (
                <field.TextField label={t('product.catalog.field.name')} required />
              )}
            />
          )}
          {kind === 'categories' && fields.has('parent_id') ? (
            <form.AppField
              name='parent'
              children={(field) => (
                <field.SelectField
                  label={t('product.catalog.field.parent')}
                  options={[
                    { value: 'none', label: t('product.catalog.parent.none') },
                    ...items
                      .filter((item) => item.id !== record?.id && item.name)
                      .map((item) => ({ value: item.name, label: item.name }))
                  ]}
                />
              )}
            />
          ) : null}
          {fields.has('desc') && (
            <div className={kind === 'categories' ? '' : 'md:col-span-2'}>
              <form.AppField
                name='description'
                children={(field) => <field.TextareaField label={t('product.field.description')} />}
              />
            </div>
          )}
          {fields.has('image') && (
            <form.AppField
              name='image'
              children={(field) => (
                <field.FileUploadField label={t('product.field.image')} maxFiles={1} />
              )}
            />
          )}
          {fields.has('status') && (
            <form.AppField
              name='status'
              children={(field) => (
                <field.RadioGroupField
                  label={t('customer.field.status')}
                  required
                  options={[
                    { value: 'active', label: t('customer.status.active') },
                    { value: 'inactive', label: t('customer.status.inactive') }
                  ]}
                />
              )}
            />
          )}
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='product-catalog-form'>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
