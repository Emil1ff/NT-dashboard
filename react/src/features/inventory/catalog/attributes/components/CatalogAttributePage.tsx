'use client';

import { useState } from 'react';
import { ProductFormDialog } from '@features/inventory/product/components/ProductFormDialog';
import { CatalogAttributeDetailDialog } from './CatalogAttributeDetailDialog';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { useAccess } from '@core/access/AccessProvider';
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
import { Field, FieldError, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { useAppForm } from '@shared/lib/form';
import {
  deleteCatalogAttribute,
  getCatalogAttributes,
  saveCatalogAttribute
} from '@services/api/catalog/catalogApi';
import type {
  CatalogAttribute,
  CatalogAttributeElement,
  CatalogAttributeInput
} from '@services/api/catalog/catalogTypes';
import {
  createCatalogAttributeSchema,
  type CatalogAttributeFormValues
} from '../../schemas/catalogAttributeSchema';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

let elementSequence = 0;

function newElement(): CatalogAttributeElement {
  elementSequence += 1;
  return {
    id: `attribute-element-${Date.now()}-${elementSequence}`,
    name: '',
    color: '#000000',
    imageName: null
  };
}

export function CatalogAttributePage() {
  const { t } = useI18n();
  const { can } = useAccess();
  const [detailId, setDetailId] = useState<number>();
  const [editing, setEditing] = useState<CatalogAttribute | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const canWriteName = can('attribute_create_edit.fields.name.update');
  const canWriteStatus = can('attribute_create_edit.fields.status.update');
  const canWriteItems = can('attribute_create_edit.fields.item_data.update');
  const canEditItems =
    canWriteItems &&
    can('attribute_detail.fields.attribute_items.view') &&
    can('attribute_detail.fields.color.view');
  const canCreate = can('attribute_create_edit.create') && canWriteName;
  const canEdit =
    can('attribute_create_edit.update') && (canWriteName || canWriteStatus || canEditItems);
  const canDelete = can('attributes.delete');
  const canView = can('attribute_detail.view');
  const canSeeActions = can('attributes.fields.action.view') && (canView || canEdit || canDelete);
  const canSearch = can('attributes.search');
  const canRefresh = can('attributes.reload');
  const visibleColumns = new Set([
    can('attributes.fields.row_index.view') && 'id',
    can('attributes.fields.name.view') && 'name',
    can('attributes.fields.status.view') && 'status',
    canSeeActions && 'actions'
  ]);

  async function save(values: CatalogAttributeInput) {
    await saveCatalogAttribute(values, editing?.id);
    void list.refresh().catch(() => undefined);
    setFormOpen(false);
    setEditing(null);
    toast.success(t(editing ? 'catalog.updated' : 'catalog.created'));
  }

  async function remove(id: number) {
    await deleteCatalogAttribute(id);
    void list.refresh().catch(() => undefined);
    toast.success(t('catalog.deleted'));
  }

  async function refresh() {
    await list.refresh();
    toast.success(t('catalog.refreshed'));
  }

  const columns = getAttributeColumns(
    t,
    canSearch,
    canView ? (item) => setDetailId(item.id) : undefined,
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
    ['catalog-attributes'],
    columns,
    getCatalogAttributes,
    (page) => page.total,
    { enabled: showRows }
  );

  return (
    <PageContainer pageTitle={t('catalog.attributes.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<CatalogAttribute, Omit<AttributeTableActionsProps, 'table'>>
          ariaLabel={t('catalog.attributes.title')}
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
          actionComponent={AttributeTableActions}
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
        <AttributeFormDialog
          key={editing?.id ?? 'create'}
          record={editing}
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open);
            if (!open) setEditing(null);
          }}
          onSave={save}
          fields={{
            name: canWriteName,
            status: canWriteStatus,
            elements: editing ? canEditItems : canWriteItems
          }}
        />
      ) : null}
      {canView && detailId !== undefined ? (
        <CatalogAttributeDetailDialog attributeId={detailId} onClose={() => setDetailId(undefined)} />
      ) : null}
      {can('attribute_detail.fields.products_action.view') && can('product_create_edit.update') ? (
        <ProductFormDialog />
      ) : null}
    </PageContainer>
  );
}

function getAttributeColumns(
  t: Translate,
  canSearch: boolean,
  onView: ((item: CatalogAttribute) => void) | undefined,
  onEdit?: (item: CatalogAttribute) => void,
  onDelete?: (id: number) => void
): ColumnDef<DataTableFeatures, CatalogAttribute>[] {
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
        <DataTableColumnHeader column={column} label={t('catalog.attributes.name')} />
      ),
      enableColumnFilter: canSearch,
      meta: {
        label: t('catalog.attributes.name'),
        placeholder: t('catalog.search'),
        variant: 'text',
        icon: Icons.search
      },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'status',
      header: t('customer.field.status'),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) =>
        row.original.status ? (
          <Badge variant={row.original.status === 'active' ? 'default' : 'secondary'}>
            {row.original.status === 'active'
              ? t('customer.status.active')
              : t('customer.status.inactive')}
          </Badge>
        ) : null
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <AttributeRowActions item={row.original} onView={onView} onEdit={onEdit} onDelete={onDelete} />
      )
    }
  ];
}

function AttributeRowActions({
  item,
  onView,
  onEdit,
  onDelete
}: {
  item: CatalogAttribute;
  onView?: (item: CatalogAttribute) => void;
  onEdit?: (item: CatalogAttribute) => void;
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
          {onView ? (
            <DropdownMenuItem onClick={() => onView(item)}>
              <Icons.eye className='mr-2 size-4' />
              {t('customer.actions.view')}
            </DropdownMenuItem>
          ) : null}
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

interface AttributeTableActionsProps {
  table: ReactTable<DataTableFeatures, CatalogAttribute, unknown>;
  onCreate?: () => void;
  onRefresh?: () => void;
}

function AttributeTableActions({ onCreate, onRefresh }: AttributeTableActionsProps) {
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

function AttributeFormDialog({
  record,
  open,
  onOpenChange,
  onSave,
  fields
}: {
  record: CatalogAttribute | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: CatalogAttributeInput) => Promise<void>;
  fields: { name: boolean; status: boolean; elements: boolean };
}) {
  const { t } = useI18n();
  const defaultValues: CatalogAttributeFormValues = {
    name: record?.name ?? '',
    status: record ? (record.status ?? '') : 'active',
    elements: record?.elements.length
      ? record.elements.map((element) => ({ ...element }))
      : [newElement()]
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createCatalogAttributeSchema(t, fields) },
    onSubmit: async ({ value }) => {
      try {
        await onSave({
          name: fields.name ? value.name : undefined,
          status: fields.status ? value.status || undefined : undefined,
          elements: fields.elements ? value.elements : undefined
        });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : t('common.error'));
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-5xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(record ? 'catalog.form.editTitle' : 'catalog.form.createTitle', {
              entity: t('catalog.attributes.singular')
            })}
          </DialogTitle>
          <DialogDescription>{t('catalog.attributes.formDescription')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0'>
          <form
            id='catalog-attribute-form'
            className='space-y-6 px-6 py-5'
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              form.handleSubmit();
            }}
          >
            {fields.name ? (
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField
                    label={t('catalog.attributes.name')}
                    description={t('catalog.attributes.nameHelp')}
                    autoFocus
                    required
                  />
                )}
              />
            ) : null}

            {fields.status ? (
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
            ) : null}

            {fields.elements ? (
              <div className='space-y-3'>
                <div className='hidden grid-cols-[minmax(12rem,1fr)_10rem_minmax(14rem,1fr)_auto] gap-3 px-3 text-sm font-medium md:grid'>
                  <span>{t('catalog.attributes.elementName')}</span>
                  <span>{t('catalog.attributes.color')}</span>
                  <span>{t('catalog.attributes.image')}</span>
                  <span className='sr-only'>{t('product.action.actions')}</span>
                </div>
                <form.Field
                  name='elements'
                  mode='array'
                  children={(elementsField) => (
                    <div className='space-y-3'>
                      {elementsField.state.value.map((element, index) => (
                        <div
                          key={element.id}
                          className='grid gap-3 rounded-xl border bg-muted/20 p-3 md:grid-cols-[minmax(12rem,1fr)_10rem_minmax(14rem,1fr)_auto] md:items-start'
                        >
                          <form.AppField
                            name={`elements[${index}].name`}
                            children={(field) => (
                              <field.TextField
                                label={t('catalog.attributes.elementName')}
                                placeholder={t('catalog.attributes.valuePlaceholder')}
                                required
                              />
                            )}
                          />
                          <form.Field
                            name={`elements[${index}].color`}
                            children={(field) => (
                              <Field>
                                <FieldLabel htmlFor={`attribute-color-${index}`}>
                                  {t('catalog.attributes.color')}
                                </FieldLabel>
                                <Input
                                  id={`attribute-color-${index}`}
                                  type='color'
                                  className='h-9 w-full cursor-pointer p-1'
                                  value={field.state.value}
                                  onChange={(event) => field.handleChange(event.target.value)}
                                />
                              </Field>
                            )}
                          />
                          <form.Field
                            name={`elements[${index}].imageName`}
                            children={(field) => (
                              <Field>
                                <FieldLabel htmlFor={`attribute-image-${index}`}>
                                  {t('catalog.attributes.image')}
                                </FieldLabel>
                                <Input
                                  id={`attribute-image-${index}`}
                                  type='file'
                                  accept='image/png,image/jpeg'
                                  onChange={(event) =>
                                    field.handleChange(event.target.files?.[0]?.name ?? null)
                                  }
                                />
                              </Field>
                            )}
                          />
                          <Button
                            type='button'
                            variant='outline'
                            size='icon'
                            className='mt-7 text-destructive hover:text-destructive'
                            aria-label={t('catalog.attributes.removeElement', { index: index + 1 })}
                            onClick={() => elementsField.removeValue(index)}
                          >
                            <Icons.trash className='size-4' />
                          </Button>
                        </div>
                      ))}
                      {elementsField.state.meta.errors.length ? (
                        <FieldError errors={elementsField.state.meta.errors} />
                      ) : null}
                      <Button
                        type='button'
                        variant='outline'
                        onClick={() => elementsField.pushValue(newElement())}
                      >
                        <Icons.add data-icon='inline-start' />
                        {t('catalog.attributes.addElement')}
                      </Button>
                    </div>
                  )}
                />
              </div>
            ) : null}
          </form>
        </ScrollArea>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='catalog-attribute-form'>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
