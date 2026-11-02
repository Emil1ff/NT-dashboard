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
import { FieldGroup } from '@shared/components/ui/Field';
import { useAppForm } from '@shared/lib/form';
import { LoadingButton } from '@shared/components/ui/LoadingButton';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@shared/components/ui/Sheet';
import { Icons } from '@shared/components/Icons';
import type { User } from '@services/api/user/userTypes';
import { toast } from 'sonner';
import { userSchema, type UserFormValues } from '../schemas/userSchema';
import { ROLE_OPTIONS } from './userTable/UserOptions';

const STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
  { value: 'Invited', label: 'Invited' }
];

interface UserFormSheetProps {
  user?: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserFormSheet({ user, open, onOpenChange }: UserFormSheetProps) {
  const dispatch = useAppDispatch();
  const saveStatus = useAppSelector(selectUserSaveStatus);
  const isEdit = !!user;

  const form = useAppForm({
    defaultValues: {
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      role: user?.role ?? '',
      status: user?.status ?? 'Active'
    } as UserFormValues,
    validators: {
      onSubmit: userSchema
    },
    onSubmit: async ({ value }) => {
      try {
        if (isEdit) {
          await dispatch(updateUser({ id: user.id, values: value })).unwrap();
          toast.success('User updated');
        } else {
          await dispatch(createUser(value)).unwrap();
          toast.success('User created');
          form.reset();
        }
        onOpenChange(false);
      } catch {
        toast.error(`Couldn't ${isEdit ? 'update' : 'create'} user. Try again.`);
      }
    }
  });

  const isPending = saveStatus === 'loading';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>{isEdit ? 'Edit User' : 'New User'}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? 'Update the user details below.'
              : 'Fill in the details to create a new user.'}
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-auto'>
          <form
            id='user-form-sheet'
            className='space-y-4 p-4 md:p-4'
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <div className='grid grid-cols-2 gap-4'>
                <form.AppField
                  name='first_name'
                  children={(field) => (
                    <field.TextField label='First Name' required placeholder='John' />
                  )}
                />
                <form.AppField
                  name='last_name'
                  children={(field) => (
                    <field.TextField label='Last Name' required placeholder='Doe' />
                  )}
                />
              </div>

              <form.AppField
                name='email'
                children={(field) => (
                  <field.TextField
                    label='Email'
                    required
                    type='email'
                    placeholder='john@example.com'
                  />
                )}
              />

              <form.AppField
                name='phone'
                children={(field) => (
                  <field.TextField label='Phone' required type='tel' placeholder='(555) 123-4567' />
                )}
              />

              <form.AppField
                name='role'
                children={(field) => (
                  <field.SelectField
                    label='Role'
                    required
                    options={ROLE_OPTIONS}
                    placeholder='Select role'
                  />
                )}
              />

              <form.AppField
                name='status'
                children={(field) => (
                  <field.SelectField
                    label='Status'
                    required
                    options={STATUS_OPTIONS}
                    placeholder='Select status'
                  />
                )}
              />
            </FieldGroup>
          </form>
        </div>

        <SheetFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <LoadingButton loading={isPending} type='submit' form='user-form-sheet'>
            {isEdit ? 'Update User' : 'Create User'}
          </LoadingButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function UserFormSheetTrigger() {
  const dispatch = useAppDispatch();
  const formMode = useAppSelector(selectUserFormMode);
  const isOpen = formMode === 'create';

  return (
    <>
      <Button onClick={() => dispatch(openCreateUser())}>
        <Icons.add className='mr-2 h-4 w-4' /> Add User
      </Button>
      <UserFormSheet
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) dispatch(closeUserForm());
        }}
      />
    </>
  );
}
