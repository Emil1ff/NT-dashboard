import { useRef, useState } from 'react';
import { useStore } from '@tanstack/react-form';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import PageContainer from '@core/layout/PageContainer';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { useI18n } from '@core/i18n/I18nProvider';
import {
  getShiftSettings,
  saveShiftSetting,
  type ShiftSetting,
  type ShiftSettings
} from '@services/api/cashierShift/cashierShiftApi';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { useAppForm } from '@shared/lib/form';
import { cashierAmountPattern, shiftSettingSchema } from '../schemas/cashierShiftSchema';

export function CashierShiftSettingsPage() {
  const { selectedBranch } = usePosBranch();
  const { t } = useI18n();
  const [selected, setSelected] = useState<ShiftSetting | null>();
  const title = t('navigation.Kassa növbəsi ayarları');
  const settings = useServerList(
    ['shift-settings'],
    settingsColumns(t, false, setSelected),
    getShiftSettings,
    (data) => data.total
  );
  const columns = settingsColumns(t, settings.data?.options.can_edit === true, setSelected);

  return (
    <PageContainer
      pageTitle={title}
      scrollMode='contained'
      pageHeaderAction={
        settings.data?.options.can_edit && (
          <Button onClick={() => setSelected(null)}>{t('cashierShift.newSetting')}</Button>
        )
      }
    >
      <DataListTable<ShiftSetting>
        ariaLabel={title}
        loading={settings.loading}
        error={settings.error}
        onRetry={() => void settings.refresh().catch(() => undefined)}
        options={{
          data: settings.data?.data ?? [],
          columns,
          mode: 'server',
          pageCount: settings.pageCount,
          shallow: true,
          initialState: {
            pagination: { pageIndex: 0, pageSize: 20 },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
      />
      {settings.data && selected !== undefined && (
        <SettingsDialog
          options={settings.data.options}
          setting={selected}
          branch={selectedBranch.id}
          onClose={() => setSelected(undefined)}
          onSaved={() => {
            toast.success(t('cashierShift.saved'));
            setSelected(undefined);
            void settings.refresh().catch(() => undefined);
          }}
        />
      )}
    </PageContainer>
  );
}

function SettingsDialog({
  setting,
  options,
  branch,
  onSaved,
  onClose
}: {
  setting: ShiftSetting | null;
  options: ShiftSettings['options'];
  branch: number;
  onSaved: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const form = useAppForm({
    defaultValues: {
      cashier: setting?.user ? String(setting.user.id) : '',
      opening:
        setting?.default_opening_amount == null ? '' : String(setting.default_opening_amount),
      active: setting?.active ?? true,
      mode: setting?.handover_recipient_mode ?? 'store_manager',
      recipient: setting?.handover_recipient ? String(setting.handover_recipient.id) : ''
    },
    validators: { onSubmit: shiftSettingSchema },
    onSubmit: async ({ value }) => {
      if (busy.current) return;
      busy.current = true;
      setError('');
      setSaving(true);
      try {
        await saveShiftSetting({
          user_id: Number(value.cashier),
          store_id: branch,
          default_opening_amount: value.opening.trim().replace(',', '.') || null,
          active: value.active,
          handover_recipient_mode: options.can_edit_recipient ? value.mode : undefined,
          handover_recipient_user_id:
            options.can_edit_recipient && value.mode === 'user' && value.recipient
              ? Number(value.recipient)
              : undefined
        });
        onSaved();
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : t('common.error'));
      } finally {
        busy.current = false;
        setSaving(false);
      }
    }
  });
  const value = useStore(form.store, (state) => state.values);
  const canSubmit =
    Boolean(value.cashier) &&
    (!value.opening || cashierAmountPattern.test(value.opening.trim().replace(',', '.'))) &&
    (!options.can_edit_recipient || value.mode !== 'user' || Boolean(value.recipient));

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy.current) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('navigation.Kassa növbəsi ayarları')}</DialogTitle>
          <DialogDescription>
            {setting?.user?.name ?? t('cashierShift.newSetting')}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
          className='space-y-3'
        >
          <Field>
            <FieldLabel htmlFor='shift-setting-user'>{t('cashierShift.cashier')}</FieldLabel>
            <select
              id='shift-setting-user'
              className='h-10 rounded-md border bg-background px-2'
              required
              disabled={Boolean(setting)}
              value={value.cashier}
              onChange={(event) => form.setFieldValue('cashier', event.target.value)}
            >
              <option value=''>{t('cashierShift.selectUser')}</option>
              {options.cashiers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </Field>
          <Field>
            <FieldLabel htmlFor='shift-setting-open'>{t('cashierShift.opening')}</FieldLabel>
            <Input
              id='shift-setting-open'
              inputMode='decimal'
              value={value.opening}
              onChange={(event) => form.setFieldValue('opening', event.target.value)}
            />
          </Field>
          {options.can_edit_recipient && (
            <Field>
              <FieldLabel htmlFor='shift-setting-mode'>{t('cashierShift.recipient')}</FieldLabel>
              <select
                id='shift-setting-mode'
                className='h-10 rounded-md border bg-background px-2'
                value={value.mode}
                onChange={(event) =>
                  form.setFieldValue(
                    'mode',
                    event.target.value === 'user' ? 'user' : 'store_manager'
                  )
                }
              >
                <option value='store_manager'>{t('cashierShift.manager')}</option>
                <option value='user'>{t('cashierShift.selectUser')}</option>
              </select>
            </Field>
          )}
          {options.can_edit_recipient && value.mode === 'user' && (
            <Field>
              <FieldLabel htmlFor='shift-setting-recipient'>
                {t('cashierShift.recipient')}
              </FieldLabel>
              <select
                id='shift-setting-recipient'
                className='h-10 rounded-md border bg-background px-2'
                required
                value={value.recipient}
                onChange={(event) => form.setFieldValue('recipient', event.target.value)}
              >
                <option value=''>{t('cashierShift.selectUser')}</option>
                {options.recipients.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <label className='flex items-center gap-2 text-sm'>
            <input
              type='checkbox'
              checked={value.active}
              onChange={(event) => form.setFieldValue('active', event.target.checked)}
            />
            {t('cashierShift.active')}
          </label>
          {error && (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant='outline' type='button' disabled={saving} onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type='submit' disabled={saving || !canSubmit}>
              {t('cashierShift.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function settingsColumns(
  t: ReturnType<typeof useI18n>['t'],
  canEdit: boolean,
  setSelected: (item: ShiftSetting) => void
): ColumnDef<DataTableFeatures, ShiftSetting>[] {
  return [
    { accessorKey: 'id', header: 'ID', enableHiding: false },
    { id: 'user', accessorFn: (item) => item.user?.name ?? '—', header: t('cashierShift.cashier') },
    { accessorKey: 'default_opening_amount', header: t('cashierShift.opening') },
    {
      id: 'recipient',
      accessorFn: (item) =>
        item.handover_recipient?.name ??
        (item.handover_recipient_mode === 'store_manager' ? t('cashierShift.manager') : '—'),
      header: t('cashierShift.recipient')
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      cell: ({ row }) =>
        canEdit &&
        row.original.user &&
        typeof row.original.active === 'boolean' &&
        'default_opening_amount' in row.original && (
          <Button variant='outline' size='sm' onClick={() => setSelected(row.original)}>
            {t('cashierShift.edit')}
          </Button>
        )
    }
  ];
}
