'use client';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeUserForm,
  createUser,
  openCreateUser,
  selectUserFormMode,
  selectUserSaveStatus,
  updateUser
} from '@core/store/slices/userSlice';
import { Button } from '@shared/components/ui/Button';
import { FieldGroup, FieldSet, FieldLegend } from '@shared/components/ui/Field';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { useAppForm } from '@shared/lib/form';
import { Icons } from '@shared/components/Icons';
import type { User } from '@services/api/user/userTypes';
import { toast } from 'sonner';
import { createUserSchema, type UserFormValues } from '../schemas/userSchema';
import { ROLE_OPTIONS } from './userTable/UserOptions';
interface Props {
  user?: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
export function UserFormSheet(props: Props) {
  return props.open ? <UserDialog {...props} /> : null;
}
async function readAvatar(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const invalid = bitmap.width > 500 || bitmap.height > 500;
  bitmap.close();
  if (invalid) throw Error('Avatar ən çox 500 × 500 piksel olmalıdır');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result)), { once: true });
    reader.addEventListener('error', () => reject(Error('Avatar oxunmadı')), { once: true });
    reader.readAsDataURL(file);
  });
}
function UserDialog({ user, open, onOpenChange }: Props) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectUserSaveStatus);
  const isEdit = Boolean(user);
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
    validators: { onSubmit: createUserSchema(isEdit) },
    onSubmit: async ({ value }) => {
      const { avatar, confirmPassword: _confirmation, password, ...rest } = value;
      try {
        const avatarUrl = avatar[0] ? await readAvatar(avatar[0]) : user?.avatarUrl;
        const values = { ...rest, avatarUrl, ...(password ? { password } : {}) };
        if (user) await dispatch(updateUser({ id: user.id, values })).unwrap();
        else await dispatch(createUser(values)).unwrap();
        toast.success(isEdit ? 'İstifadəçi yeniləndi' : 'İstifadəçi yaradıldı');
        onOpenChange(false);
      } catch (error) {
        toast.error(
          typeof error === 'string'
            ? error
            : error instanceof Error
              ? error.message
              : 'Əməliyyat alınmadı'
        );
      }
    }
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid h-[calc(100dvh-2rem)] max-h-[52rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-4xl [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='shrink-0 border-b px-6 py-5 pr-12'>
          <DialogTitle>{isEdit ? 'İstifadəçini redaktə et' : 'İstifadəçi Əlavə Et'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'İstifadəçi məlumatlarını yeniləyin.'
              : 'Yeni istifadəçinin hesab məlumatlarını daxil edin.'}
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
                <FieldLegend>Hesab məlumatları</FieldLegend>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  <form.AppField
                    name='first_name'
                    children={(f) => <f.TextField label='Ad' required autoComplete='name' />}
                  />
                  <form.AppField
                    name='email'
                    children={(f) => (
                      <f.TextField label='Email' type='email' required autoComplete='email' />
                    )}
                  />
                  <form.AppField
                    name='phone'
                    children={(f) => (
                      <f.TextField
                        label='Telefon'
                        type='tel'
                        placeholder='+994 50 000 00 00'
                        autoComplete='tel'
                      />
                    )}
                  />
                  <form.AppField
                    name='role'
                    children={(f) => (
                      <f.SelectField
                        label='Rol'
                        required
                        options={ROLE_OPTIONS}
                        placeholder='Rol seçin'
                      />
                    )}
                  />
                  <form.AppField
                    name='password'
                    children={(f) => (
                      <f.TextField
                        label='Şifrə'
                        type='password'
                        required={!isEdit}
                        autoComplete='new-password'
                        description={isEdit ? 'Dəyişmək istəmirsinizsə boş saxlayın.' : undefined}
                      />
                    )}
                  />
                  <form.AppField
                    name='confirmPassword'
                    children={(f) => (
                      <f.TextField
                        label='Şifrəni təsdiqlə'
                        type='password'
                        required={!isEdit}
                        autoComplete='new-password'
                      />
                    )}
                  />
                </div>
              </FieldSet>
              <FieldSet>
                <FieldLegend>Profil</FieldLegend>
                <form.AppField
                  name='avatar'
                  children={(f) => (
                    <f.FileUploadField
                      label='Avatar'
                      maxSize={300 * 1024}
                      maxFiles={1}
                      description='PNG/JPG, ən çox 300 KB və 500 × 500 piksel'
                    />
                  )}
                />
                <form.AppField
                  name='status'
                  children={(f) => (
                    <f.RadioGroupField
                      label='Status'
                      required
                      options={[
                        { value: 'Active', label: 'Aktiv' },
                        { value: 'Inactive', label: 'Passiv' }
                      ]}
                    />
                  )}
                />
              </FieldSet>
              <FieldSet>
                <FieldLegend>Bonus</FieldLegend>
                <form.AppField
                  name='bonusMethod'
                  children={(f) => (
                    <f.RadioGroupField
                      label='Bonus metodu'
                      options={[
                        { value: 'fixed', label: 'Metod 1 (sabit %)' },
                        { value: 'tiered', label: 'Metod 2 (mərhələli %)' }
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
                        children={(f) => (
                          <f.TextField
                            type='number'
                            min={0}
                            max={100}
                            step='0.01'
                            label='Bonus % (Metod 1)'
                            description='Hesablanma: (Satış məbləği − Qaytarma məbləği) × bonus %'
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
                                  children={(f) => (
                                    <f.TextField label='Məbləğdən (₼)' type='number' min={0} />
                                  )}
                                />
                                <form.AppField
                                  name={`bonusTiers[${index}].percent`}
                                  children={(f) => (
                                    <f.TextField label='Bonus %' type='number' min={0} max={100} />
                                  )}
                                />
                                <Button
                                  type='button'
                                  variant='outline'
                                  size='icon'
                                  aria-label='Mərhələni sil'
                                  disabled={field.state.value.length === 1}
                                  onClick={() => field.removeValue(index)}
                                >
                                  <Icons.trash />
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
                              <Icons.add />
                              Mərhələ əlavə et
                            </Button>
                            {field.state.meta.errors.length > 0 && (
                              <p role='alert' className='text-destructive text-sm'>
                                Mərhələ hədləri artan sıra ilə olmalıdır.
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
            Ləğv et
          </Button>
          <form.AppForm>
            <form.SubmitButton form='user-form-sheet' size='lg' disabled={status === 'loading'}>
              {isEdit ? 'Yenilə' : 'Təsdiqlə'}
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
  return (
    <>
      <Button onClick={() => dispatch(openCreateUser())}>
        <Icons.add data-icon='inline-start' />
        Yarat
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
