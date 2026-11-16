'use client';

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
import type { User } from '@services/api/user/userTypes';
import { toast } from 'sonner';
import { createUserSchema, type UserFormValues } from '../schemas/userSchema';
import { getRoleOptions } from './userTable/UserOptions';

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

function UserDialog({ user, open, onOpenChange }: Props) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectUserSaveStatus);
  const { t } = useI18n();
  const isEdit = Boolean(user);
  const roleOptions = getRoleOptions(t);
  const form = useAppForm({
    defaultValues: {
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      password: '',
      confirmPassword: '',
      role: user?.role ?? '',
      status: user?.status === 'Inactive' ? 'Inactive' : 'Active',
      avatar: [],
      bonusMethod: user?.bonusMethod ?? 'fixed',
      bonusPercent: user?.bonusPercent ?? 0,
      bonusTiers: user?.bonusTiers ?? [{ from: 0, percent: 0 }]
    } as UserFormValues,
    validators: { onSubmit: createUserSchema(t, isEdit) },
    onSubmit: async ({ value }) => {
      const { avatar, confirmPassword: _confirmation, password, ...rest } = value;

      try {
        const avatarUrl = avatar[0] ? await readAvatar(avatar[0], t) : user?.avatarUrl;
        const values = { ...rest, avatarUrl, ...(password ? { password } : {}) };

        if (user) await dispatch(updateUser({ id: user.id, values })).unwrap();
        else await dispatch(createUser(values)).unwrap();

        toast.success(t(isEdit ? 'user.updated' : 'user.created'));
        onOpenChange(false);
      } catch {
        toast.error(t(isEdit ? 'user.updateError' : 'user.createError'));
      }
    }
  });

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
            id='user-form-sheet'
            className='px-6 py-5'
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
          >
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
                        autoComplete='name'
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
                        { value: 'Active', label: t('customer.status.active') },
                        { value: 'Inactive', label: t('customer.status.inactive') }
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
          </form>
        </ScrollArea>

        <DialogFooter className='mx-0 mb-0 shrink-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' size='lg' type='button' onClick={() => onOpenChange(false)}>
            {t('customer.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='user-form-sheet' size='lg' disabled={status === 'loading'}>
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
