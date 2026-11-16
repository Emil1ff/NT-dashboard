'use client';

import { useI18n } from '@core/i18n/I18nProvider';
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

export interface ManagementFormDialogProps {
  kind: ManagementRecordKind;
  open: boolean;
  record?: { id: string; [key: string]: string };
  onOpenChange: (open: boolean) => void;
  onSave: (values: Record<string, string>, id?: string) => void;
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
  email: '',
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
    email: record.email ?? '',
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
  onOpenChange,
  onSave
}: ManagementFormDialogProps) {
  const { t } = useI18n();
  const copy = getDialogCopy(kind);
  const formId = `management-${kind}-form`;
  const isEdit = Boolean(record);
  const form = useAppForm({
    defaultValues: getInitialValues(record),
    validators: { onSubmit: createManagementFormSchema(t) },
    onSubmit: ({ value }) => {
      if (kind === 'roles') {
        onSave({ name: value.name }, record?.id);
      } else if (kind === 'stores') {
        onSave(
          {
            code: value.code,
            name: value.name,
            address: value.address || '—',
            phone: value.phone,
            manager: value.manager,
            cashier: value.cashier,
            warehouse: value.warehouse,
            status: value.status,
            returnCodeRequired: String(value.returnCodeRequired)
          },
          record?.id
        );
      } else {
        onSave(
          {
            name: value.name,
            email: value.email,
            bonusMethod: value.bonusMethod,
            bonusPercent: `${value.bonusPercent}%`,
            bonusStages: value.bonusMethod === 'staged' ? value.bonusStages : '—'
          },
          record?.id
        );
      }
      onOpenChange(false);
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
                    <form.AppField
                      name='code'
                      children={(field) => <field.TextField label={t('management.field.code')} />}
                    />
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
                      name='address'
                      children={(field) => (
                        <field.TextField label={t('management.field.address')} />
                      )}
                    />
                    <form.AppField
                      name='phone'
                      children={(field) => (
                        <field.TextField label={t('management.field.phone')} type='tel' />
                      )}
                    />
                    <form.AppField
                      name='manager'
                      children={(field) => (
                        <field.SelectField
                          label={t('management.field.manager')}
                          placeholder={t('management.placeholder.manager')}
                          options={[{ value: 'manager-1', label: 'Manager' }]}
                        />
                      )}
                    />
                    <form.AppField
                      name='cashier'
                      children={(field) => (
                        <field.SelectField
                          label={t('management.field.cashier')}
                          placeholder={t('management.placeholder.cashier')}
                          options={[{ value: 'cashier-1', label: 'Kassir 1' }]}
                        />
                      )}
                    />
                    <form.AppField
                      name='warehouse'
                      children={(field) => (
                        <field.SelectField
                          label={t('management.field.warehouse')}
                          placeholder={t('management.placeholder.warehouse')}
                          options={[{ value: 'main', label: t('management.option.mainWarehouse') }]}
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
                    <form.AppField
                      name='returnCodeRequired'
                      children={(field) => (
                        <field.SwitchField label={t('management.field.returnCode')} />
                      )}
                    />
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
                  </div>
                ) : null}
              </FieldSet>
            </FieldGroup>
          </form>
        </ScrollArea>

        <DialogFooter className='mx-0 mb-0 shrink-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' size='lg' type='button' onClick={() => onOpenChange(false)}>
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
