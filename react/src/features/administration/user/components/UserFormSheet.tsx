'use client';

import { useEffect, useId, useState } from 'react';
import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeUserForm,
  createUser,
  openCreateUser,
  selectUserFormMode,
  selectUserSaveStatus,
  updateUser
} from '@core/store/slices/userSlice';
import { Icons } from '@shared/components/Icons';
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
import {
  getUser,
  getUserBranchAssignmentContext,
  getUserBranchIds,
  getUserRoleOptions
} from '@services/api/user/userApi';
import type { User, UserBranchOption } from '@services/api/user/userTypes';
import { toast } from 'sonner';
import { createUserSchema, type UserFormValues } from '../schemas/userSchema';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

interface Props {
  user?: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserFormSheet(props: Props) {
  return props.open ? <UserDialog {...props} /> : null;
}

async function readAvatar(file: File, t: Translate): Promise<string> {
  let bitmap: ImageBitmap;

  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(t('user.validation.avatarRead'));
  }

  const invalidDimensions = bitmap.width > 500 || bitmap.height > 500;
  bitmap.close();

  if (invalidDimensions) throw new Error(t('user.validation.avatarDimensions'));

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result)), { once: true });
    reader.addEventListener('error', () => reject(new Error(t('user.validation.avatarRead'))), {
      once: true
    });
    reader.readAsDataURL(file);
  });
}

function userFormValues(user?: User, branchIds: number[] = []): UserFormValues {
  const bonusTiers = user?.bonusTiers?.length ? user.bonusTiers : [{ from: 0, percent: 0 }];
  return {
    first_name: user?.first_name ?? '',
    last_name: user?.last_name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    password: '',
    confirmPassword: '',
    role: user?.role ?? '',
    branchIds: branchIds.map(String),
    status: user?.status ?? 'active',
    avatar: [],
    bonusMethod: user?.bonusMethod ?? 'fixed',
    bonusPercent: user?.bonusPercent ?? 0,
    bonusTiers
  };
}

function UserDialog({ user, open, onOpenChange }: Props) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectUserSaveStatus);
  const { t } = useI18n();
  const isEdit = Boolean(user);
  const formId = useId();
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [defaultValues, setDefaultValues] = useState(() => userFormValues());
  const [roleOptions, setRoleOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [branchOptions, setBranchOptions] = useState<UserBranchOption[]>([]);
  const [canManageBranches, setCanManageBranches] = useState(false);
  const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const requiredLookupEmpty = loadStatus === 'ready' && roleOptions.length === 0;
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createUserSchema(t, isEdit) },
    onSubmitInvalid: () => {
      setSaveError(t('user.validation.reviewFields'));
    },
    onSubmit: async ({ value }) => {
      setSaveError('');
      const { avatar, branchIds, confirmPassword: _confirmation, password, ...rest } = value;

      try {
        if (user && detailUser?.id !== user.id) throw new Error(t('user.updateError'));
        const avatarUrl = avatar[0]
          ? await readAvatar(avatar[0], t)
          : (detailUser?.avatarUrl ?? user?.avatarUrl);
        const selectedBranches = branchIds.map(Number).filter((branchId) => branchId > 0);
        const existingBranches = detailUser?.branchIds ?? [];
        const branchesChanged =
          selectedBranches.length !== existingBranches.length ||
          selectedBranches.some((branchId) => !existingBranches.includes(branchId));
        const values = {
          ...rest,
          avatarUrl,
          ...(password ? { password } : {}),
          ...(canManageBranches && (!isEdit || branchesChanged)
            ? { branchIds: selectedBranches }
            : {})
        };

        if (user) await dispatch(updateUser({ id: user.id, values })).unwrap();
        else await dispatch(createUser(values)).unwrap();

        toast.success(t(isEdit ? 'user.updated' : 'user.created'));
        onOpenChange(false);
      } catch (error) {
        setSaveError(
          typeof error === 'string'
            ? error
            : error instanceof Error
              ? error.message
              : t(isEdit ? 'user.updateError' : 'user.createError')
        );
      }
    }
  });

  useEffect(() => {
    if (!open) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setDetailUser(null);
      setRoleOptions([]);
      setBranchOptions([]);
      setCanManageBranches(false);
      setLoadError('');
      setLoadStatus('loading');
      form.reset();
    });
    const userRequest = user ? getUser(user.id, user) : Promise.resolve(null);
    void Promise.all([getUserRoleOptions(), userRequest, getUserBranchAssignmentContext()])
      .then(async ([roles, response, branchContext]) => {
        if (!active) return;
        const branchIds =
          user && branchContext.canManage
            ? await getUserBranchIds(user.id)
            : branchContext.selectedBranchId
              ? [branchContext.selectedBranchId]
              : [];
        if (!active) return;
        setRoleOptions(roles);
        setBranchOptions(branchContext.branches);
        setCanManageBranches(branchContext.canManage);
        if (user && (!response?.success || !response.user)) {
          throw new Error(response?.message ?? t('user.updateError'));
        }
        const detail = response?.user;
        setDetailUser(detail ? { ...detail, branchIds } : null);
        const values = userFormValues(detail, branchIds);
        setDefaultValues(values);
        form.reset(values, { keepDefaultValues: true });
        setLoadStatus('ready');
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : t('user.updateError');
        setLoadError(message);
        setLoadStatus('error');
        toast.error(message);
      });
    return () => {
      active = false;
    };
  }, [form, open, t, user]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid h-[calc(100dvh-2rem)] max-h-[52rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-4xl [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='shrink-0 border-b px-6 py-5 pr-12'>
          <DialogTitle>{t(isEdit ? 'user.form.editTitle' : 'user.form.createTitle')}</DialogTitle>
          <DialogDescription>
            {t(isEdit ? 'user.form.editDescription' : 'user.form.createDescription')}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className='min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]]:overscroll-contain'>
          <form
            id={formId}
            noValidate
            className='px-6 py-5'
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
          >
            {loadStatus !== 'ready' ? (
              <div
                role={loadStatus === 'error' ? 'alert' : 'status'}
                className={
                  loadStatus === 'error'
                    ? 'text-destructive rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm'
                    : 'text-muted-foreground rounded-lg border p-4 text-sm'
                }
              >
                {loadStatus === 'error'
                  ? `${t('common.error')}: ${loadError}`
                  : t('common.loading')}
              </div>
            ) : requiredLookupEmpty ? (
              <div role='status' className='text-muted-foreground rounded-lg border p-4 text-sm'>
                {t('table.empty.noData.title')}
              </div>
            ) : (
              <FieldGroup className='gap-7'>
                <FieldSet>
                  <FieldLegend>{t('user.section.account')}</FieldLegend>
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <form.AppField
                      name='first_name'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.firstName')}
                          required
                          autoComplete='given-name'
                        />
                      )}
                    />
                    <form.AppField
                      name='last_name'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.lastName')}
                          autoComplete='family-name'
                        />
                      )}
                    />
                    <form.AppField
                      name='email'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.email')}
                          type='email'
                          required
                          autoComplete='email'
                        />
                      )}
                    />
                    <form.AppField
                      name='phone'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.phone')}
                          type='tel'
                          placeholder='+994 50 000 00 00'
                          autoComplete='tel'
                        />
                      )}
                    />
                    <form.AppField
                      name='role'
                      children={(field) => (
                        <field.SelectField
                          label={t('user.role')}
                          required
                          options={roleOptions}
                          placeholder={t('customer.placeholder.select')}
                        />
                      )}
                    />
                    <form.AppField
                      name='password'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.password')}
                          type='password'
                          required={!isEdit}
                          autoComplete='new-password'
                          description={isEdit ? t('user.password.editHint') : undefined}
                        />
                      )}
                    />
                    <form.AppField
                      name='confirmPassword'
                      children={(field) => (
                        <field.TextField
                          label={t('customer.field.confirmPassword')}
                          type='password'
                          required={!isEdit}
                          autoComplete='new-password'
                        />
                      )}
                    />
                  </div>
                </FieldSet>

                {canManageBranches && (
                  <FieldSet>
                    <FieldLegend>{t('user.section.branches')}</FieldLegend>
                    {branchOptions.length > 0 ? (
                      <form.AppField
                        name='branchIds'
                        mode='array'
                        children={(field) => (
                          <field.CheckboxGroupField
                            label={t('user.field.allowedBranches')}
                            description={t('user.field.allowedBranchesDescription')}
                            options={branchOptions.map((branch) => ({
                              value: String(branch.id),
                              label: branch.code ? `${branch.name} · ${branch.code}` : branch.name
                            }))}
                            className='grid gap-3 md:grid-cols-2'
                          />
                        )}
                      />
                    ) : (
                      <div className='rounded-xl border border-dashed p-4 text-sm text-muted-foreground'>
                        {t('user.branches.noneAvailable')}
                      </div>
                    )}
                  </FieldSet>
                )}

                <FieldSet>
                  <FieldLegend>{t('user.section.profile')}</FieldLegend>
                  <form.AppField
                    name='avatar'
                    children={(field) => (
                      <field.FileUploadField
                        label={t('customer.field.avatar')}
                        maxSize={300 * 1024}
                        maxFiles={1}
                        description={t('user.field.avatarDescription')}
                      />
                    )}
                  />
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
                </FieldSet>

                <FieldSet>
                  <FieldLegend>{t('user.section.bonus')}</FieldLegend>
                  <form.AppField
                    name='bonusMethod'
                    children={(field) => (
                      <field.RadioGroupField
                        label={t('user.field.bonusMethod')}
                        options={[
                          { value: 'fixed', label: t('user.bonus.fixed') },
                          { value: 'tiered', label: t('user.bonus.tiered') }
                        ]}
                      />
                    )}
                  />
                  <form.Subscribe
                    selector={(state) => state.values.bonusMethod}
                    children={(method) =>
                      method === 'fixed' ? (
                        <form.AppField
                          name='bonusPercent'
                          children={(field) => (
                            <field.TextField
                              type='number'
                              min={0}
                              max={100}
                              step='0.01'
                              label={t('user.field.bonusPercent')}
                              description={t('user.bonus.calculation')}
                            />
                          )}
                        />
                      ) : (
                        <form.Field
                          name='bonusTiers'
                          mode='array'
                          children={(field) => (
                            <div className='space-y-4'>
                              {field.state.value.map((_tier, index) => (
                                <div
                                  key={index}
                                  className='grid grid-cols-[1fr_1fr_auto] items-end gap-3'
                                >
                                  <form.AppField
                                    name={`bonusTiers[${index}].from`}
                                    children={(tierField) => (
                                      <tierField.TextField
                                        label={t('user.field.tierFrom')}
                                        type='number'
                                        min={0}
                                      />
                                    )}
                                  />
                                  <form.AppField
                                    name={`bonusTiers[${index}].percent`}
                                    children={(tierField) => (
                                      <tierField.TextField
                                        label={t('user.field.tierPercent')}
                                        type='number'
                                        min={0}
                                        max={100}
                                      />
                                    )}
                                  />
                                  <Button
                                    type='button'
                                    variant='outline'
                                    size='icon'
                                    aria-label={t('user.bonus.removeTier')}
                                    disabled={field.state.value.length === 1}
                                    onClick={() => field.removeValue(index)}
                                  >
                                    <Icons.trash aria-hidden='true' />
                                  </Button>
                                </div>
                              ))}
                              <Button
                                type='button'
                                variant='outline'
                                onClick={() =>
                                  field.pushValue({
                                    from: (field.state.value.at(-1)?.from ?? 0) + 1000,
                                    percent: 0
                                  })
                                }
                              >
                                <Icons.add aria-hidden='true' />
                                {t('user.bonus.addTier')}
                              </Button>
                              {field.state.meta.errors.length > 0 && (
                                <p role='alert' className='text-destructive text-sm'>
                                  {t('user.validation.tiersAscending')}
                                </p>
                              )}
                            </div>
                          )}
                        />
                      )
                    }
                  />
                </FieldSet>
              </FieldGroup>
            )}
          </form>
        </ScrollArea>

        <DialogFooter className='mx-0 mb-0 shrink-0 flex-wrap items-center rounded-b-xl px-6 py-4'>
          {saveError ? (
            <p role='alert' className='mr-auto min-w-0 flex-1 text-sm text-destructive'>
              {saveError}
            </p>
          ) : null}
          <Button variant='outline' size='lg' type='button' onClick={() => onOpenChange(false)}>
            {t('customer.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton
              form={formId}
              size='lg'
              disabled={
                status === 'loading' ||
                loadStatus !== 'ready' ||
                requiredLookupEmpty ||
                Boolean(user && detailUser?.id !== user.id)
              }
            >
              {isEdit ? t('customer.update') : t('user.confirm')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UserFormSheetTrigger() {
  const dispatch = useAppDispatch();
  const mode = useAppSelector(selectUserFormMode);
  const { t } = useI18n();

  return (
    <>
      <Button onClick={() => dispatch(openCreateUser())}>
        <Icons.add data-icon='inline-start' aria-hidden='true' />
        {t('user.add')}
      </Button>
      <UserFormSheet
        open={mode === 'create'}
        onOpenChange={(open) => {
          if (!open) dispatch(closeUserForm());
        }}
      />
    </>
  );
}
