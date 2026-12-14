'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import type { storeFormPermissions } from '@core/access/accessConfig';
import type { TranslationKey } from '@core/i18n/i18n';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { FieldGroup, FieldLegend, FieldSet } from '@shared/components/ui/Field';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { useAppForm } from '@shared/lib/form';
import { cn } from '@shared/lib/utils';
import {
  createManagementFormSchema,
  type ManagementFormValues
} from '../schemas/managementFormSchema';

export type ManagementRecordKind = 'roles' | 'stores' | 'salesRepresentatives';

export interface ManagementSelectOption {
  value: string;
  label: string;
}

export interface ManagementStoreOptions {
  managers: ManagementSelectOption[];
  cashiers: ManagementSelectOption[];
  warehouses: ManagementSelectOption[];
}

export interface ManagementFormDialogProps {
  kind: ManagementRecordKind;
  open: boolean;
  record?: { id: string; [key: string]: string };
  storeOptions?: ManagementStoreOptions;
  canEditStoreField?: (field: keyof typeof storeFormPermissions) => boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: Record<string, string>, id?: string) => void | Promise<void>;
}

const emptyValues: ManagementFormValues = {
  code: '',
  name: '',
  address: '',
  phone: '',
  manager: '',
  cashier: '',
  warehouse: '',
  status: 'active',
  returnCodeRequired: false,
  returnCode: '',
  currentPassword: '',
  email: '',
  password: '',
  bonusMethod: 'flat',
  bonusPercent: 0,
  bonusStages: ''
};

function getInitialValues(record?: ManagementFormDialogProps['record']): ManagementFormValues {
  if (!record) return emptyValues;

  return {
    code: record.code ?? '',
    name: record.name ?? '',
    address: record.address === '—' ? '' : (record.address ?? ''),
    phone: record.phone ?? '',
    manager: record.manager ?? '',
    cashier: record.cashier ?? '',
    warehouse: record.warehouse ?? '',
    status: record.status === 'inactive' ? 'inactive' : 'active',
    returnCodeRequired: record.returnCodeRequired === 'true',
    returnCode: '',
    currentPassword: '',
    email: record.email ?? '',
    password: '',
    bonusMethod: record.bonusMethod === 'staged' ? 'staged' : 'flat',
    bonusPercent: Number((record.bonusPercent ?? '0').replace('%', '')) || 0,
    bonusStages: record.bonusStages === '—' ? '' : (record.bonusStages ?? '')
  };
}

function getDialogCopy(kind: ManagementRecordKind) {
  const copy: Record<ManagementRecordKind, { title: TranslationKey; description: TranslationKey }> =
    {
      roles: {
        title: 'management.roleForm.title',
        description: 'management.roleForm.description'
      },
      stores: {
        title: 'management.storeForm.title',
        description: 'management.storeForm.description'
      },
      salesRepresentatives: {
        title: 'management.salesRepresentativeForm.title',
        description: 'management.salesRepresentativeForm.description'
      }
    };

  return copy[kind];
}

function getDialogSize(kind: ManagementRecordKind) {
  return {
    roles: 'sm:max-w-lg',
    stores: 'sm:max-w-4xl',
    salesRepresentatives: 'sm:max-w-3xl'
  }[kind];
}

export function ManagementFormDialog({
  kind,
  open,
  record,
  storeOptions,
  canEditStoreField,
  onOpenChange,
  onSave
}: ManagementFormDialogProps) {
  const { t } = useI18n();
  const copy = getDialogCopy(kind);
  const formId = `management-${kind}-form`;
  const isEdit = Boolean(record);
  const canEdit = (field: keyof typeof storeFormPermissions) => canEditStoreField?.(field) ?? true;
  const preserve = (field: keyof typeof storeFormPermissions, flag: string) =>
    canEdit(field) ? (record?.[flag] ?? '') : 'true';
  const canToggleReturnCode =
    canEdit('returnCodeRequired') &&
    (canEdit('returnCode') || record?.returnCodeRequired === 'true');
  const form = useAppForm({
    defaultValues: getInitialValues(record),
    validators: {
      onSubmit: createManagementFormSchema(
        t,
        kind,
        isEdit,
        record?.returnCodeRequired === 'true',
        kind !== 'stores' || canEdit('name')
      )
    },
    onSubmit: async ({ value }) => {
      try {
        if (kind === 'roles') {
          await onSave({ name: value.name }, record?.id);
        } else if (kind === 'stores') {
          await onSave(
            {
              code: value.code,
              name: value.name,
              address: value.address || '—',
              phone: value.phone,
              manager: canEdit('manager') ? value.manager : '',
              cashier: canEdit('cashier') ? value.cashier : '',
              warehouse: canEdit('warehouse') ? value.warehouse : '',
              status: value.status,
              returnCodeRequired: String(value.returnCodeRequired),
              returnCode: canEdit('returnCode') ? value.returnCode : '',
              currentPassword: canEdit('returnCode') ? value.currentPassword : '',
              preserveName: preserve('name', 'preserveName'),
              preserveCode: preserve('code', 'preserveCode'),
              preserveAddress: preserve('address', 'preserveAddress'),
              preservePhone: preserve('phone', 'preservePhone'),
              preserveManager: preserve('manager', 'preserveManager'),
              preserveCashier: preserve('cashier', 'preserveCashier'),
              preserveWarehouse: preserve('warehouse', 'preserveWarehouse'),
              preserveStatus: preserve('status', 'preserveStatus'),
              preserveReturnCodeRequired: preserve(
                'returnCodeRequired',
                'preserveReturnCodeRequired'
              )
            },
            record?.id
          );
        } else {
          await onSave(
            {
              name: value.name,
              email: value.email,
              phone: value.phone,
              password: value.password,
              status: value.status,
              bonusMethod: value.bonusMethod,
              bonusPercent: `${value.bonusPercent}%`,
              bonusStages: value.bonusMethod === 'staged' ? value.bonusStages : '—'
            },
            record?.id
          );
        }
        handleOpenChange(false);
      } catch {
        // The page reports transport errors and the dialog remains open for correction.
      }
    }
  });

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) form.reset(getInitialValues(record));
    onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          'grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 [&>[data-slot=dialog-close]]:size-8',
          getDialogSize(kind)
        )}
      >
        <DialogHeader className='shrink-0 border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {isEdit ? `${t('management.action.edit')}: ${record?.name ?? ''}` : t(copy.title)}
          </DialogTitle>
          <DialogDescription>{t(copy.description)}</DialogDescription>
        </DialogHeader>

        <ScrollArea className='min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]]:overscroll-contain'>
          <form
            id={formId}
            className='px-6 py-5'
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              form.handleSubmit();
            }}
          >
            <FieldGroup className='gap-7'>
              <FieldSet>
                <FieldLegend>{t(copy.title)}</FieldLegend>
                {kind === 'roles' ? (
                  <form.AppField
                    name='name'
                    children={(field) => (
                      <field.TextField
                        label={t('management.field.name')}
                        placeholder={t('management.placeholder.name')}
                        required
                      />
                    )}
                  />
                ) : null}

                {kind === 'stores' ? (
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    {canEdit('code') && (
                      <form.AppField
                        name='code'
                        children={(field) => <field.TextField label={t('management.field.code')} />}
                      />
                    )}
                    {canEdit('name') && (
                      <form.AppField
                        name='name'
                        children={(field) => (
                          <field.TextField
                            label={t('management.field.name')}
                            placeholder={t('management.placeholder.name')}
                            required
                          />
                        )}
                      />
                    )}
                    {canEdit('address') && (
                      <form.AppField
                        name='address'
                        children={(field) => (
                          <field.TextField label={t('management.field.address')} />
                        )}
                      />
                    )}
                    {canEdit('phone') && (
                      <form.AppField
                        name='phone'
                        children={(field) => (
                          <field.TextField label={t('management.field.phone')} type='tel' />
                        )}
                      />
                    )}
                    {canEdit('manager') && (
                      <form.AppField
                        name='manager'
                        children={(field) => (
                          <field.SelectField
                            label={t('management.field.manager')}
                            placeholder={t('management.placeholder.manager')}
                            options={storeOptions?.managers ?? []}
                          />
                        )}
                      />
                    )}
                    {canEdit('cashier') && (
                      <form.AppField
                        name='cashier'
                        children={(field) => (
                          <field.SelectField
                            label={t('management.field.cashier')}
                            placeholder={t('management.placeholder.cashier')}
                            options={storeOptions?.cashiers ?? []}
                          />
                        )}
                      />
                    )}
                    {canEdit('warehouse') && (
                      <form.AppField
                        name='warehouse'
                        children={(field) => (
                          <field.SelectField
                            label={t('management.field.warehouse')}
                            placeholder={t('management.placeholder.warehouse')}
                            options={storeOptions?.warehouses ?? []}
                          />
                        )}
                      />
                    )}
                    {canEdit('status') && (
                      <form.AppField
                        name='status'
                        children={(field) => (
                          <field.RadioGroupField
                            label={t('management.field.status')}
                            options={[
                              { value: 'active', label: t('management.status.active') },
                              { value: 'inactive', label: t('management.status.inactive') }
                            ]}
                          />
                        )}
                      />
                    )}
                    {canToggleReturnCode && (
                      <form.AppField
                        name='returnCodeRequired'
                        children={(field) => (
                          <field.SwitchField label={t('management.field.returnCode')} />
                        )}
                      />
                    )}
                    {canEdit('returnCode') && (
                      <form.Subscribe
                        selector={(state) => state.values.returnCodeRequired}
                        children={(enabled) =>
                          enabled ? (
                            <>
                              <form.AppField
                                name='returnCode'
                                children={(field) => (
                                  <field.TextField
                                    label={t('management.field.returnCodeValue')}
                                    type='password'
                                    autoComplete='new-password'
                                    required={!isEdit || record?.returnCodeRequired !== 'true'}
                                  />
                                )}
                              />
                              {isEdit && record?.returnCodeRequired === 'true' ? (
                                <form.AppField
                                  name='currentPassword'
                                  children={(field) => (
                                    <field.TextField
                                      label={t('management.field.currentPassword')}
                                      type='password'
                                      autoComplete='current-password'
                                    />
                                  )}
                                />
                              ) : null}
                            </>
                          ) : null
                        }
                      />
                    )}
                  </div>
                ) : null}

                {kind === 'salesRepresentatives' ? (
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <form.AppField
                      name='name'
                      children={(field) => (
                        <field.TextField
                          label={t('management.field.name')}
                          placeholder={t('management.placeholder.name')}
                          required
                        />
                      )}
                    />
                    <form.AppField
                      name='email'
                      children={(field) => (
                        <field.TextField
                          label={t('management.field.email')}
                          placeholder={t('management.placeholder.email')}
                          type='email'
                          required
                        />
                      )}
                    />
                    <form.AppField
                      name='phone'
                      children={(field) => (
                        <field.TextField label={t('management.field.phone')} type='tel' />
                      )}
                    />
                    <form.AppField
                      name='password'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.password')}
                          type='password'
                          autoComplete='new-password'
                          required={!isEdit}
                          description={isEdit ? t('user.password.editHint') : undefined}
                        />
                      )}
                    />
                    <form.AppField
                      name='status'
                      children={(field) => (
                        <field.RadioGroupField
                          label={t('management.field.status')}
                          options={[
                            { value: 'active', label: t('management.status.active') },
                            { value: 'inactive', label: t('management.status.inactive') }
                          ]}
                        />
                      )}
                    />
                    <div className='md:col-span-2'>
                      <form.AppField
                        name='bonusMethod'
                        children={(field) => (
                          <field.RadioGroupField
                            label={t('management.field.bonusMethod')}
                            options={[
                              { value: 'flat', label: t('management.bonus.flat') },
                              { value: 'staged', label: t('management.bonus.staged') }
                            ]}
                          />
                        )}
                      />
                    </div>
                    <form.Subscribe
                      selector={(state) => state.values.bonusMethod}
                      children={(method) =>
                        method === 'flat' ? (
                          <form.AppField
                            name='bonusPercent'
                            children={(field) => (
                              <field.TextField
                                label={t('management.field.bonusPercent')}
                                description={t('management.field.bonusHint')}
                                type='number'
                                min={0}
                                max={100}
                                step='0.01'
                              />
                            )}
                          />
                        ) : (
                          <div className='md:col-span-2'>
                            <form.AppField
                              name='bonusStages'
                              children={(field) => (
                                <field.TextField
                                  label={t('management.field.bonusStages')}
                                  description={t('management.field.bonusStagesHint')}
                                  placeholder='0:2, 1000:3.5'
                                  required
                                />
                              )}
                            />
                          </div>
                        )
                      }
                    />
                  </div>
                ) : null}
              </FieldSet>
            </FieldGroup>
          </form>
        </ScrollArea>

        <DialogFooter className='mx-0 mb-0 shrink-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' size='lg' type='button' onClick={() => handleOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form={formId} size='lg'>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
