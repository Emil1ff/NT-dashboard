'use client';

import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@shared/components/ui/Dialog';
import { useAppForm } from '@shared/lib/form';
import { createTaskSchema, type TaskFormValues } from '../schemas/taskSchema';
import { useTaskStore } from '../utils/kanbanStore';

const defaultValues: TaskFormValues = {
  title: '',
  description: ''
};

export default function NewTaskDialog() {
  const addTask = useTaskStore((state) => state.addTask);
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createTaskSchema(t) },
    onSubmit: ({ value }) => {
      addTask(value.title, value.description);
      form.reset();
      setOpen(false);
    }
  });

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) form.reset();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant='secondary' size='sm' />}>
        {t('kanban.action.addNewTask')}
      </DialogTrigger>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('kanban.form.title')}</DialogTitle>
          <DialogDescription>{t('kanban.form.description')}</DialogDescription>
        </DialogHeader>
        <form
          id='task-form'
          className='grid gap-4 px-6 py-5'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          <form.AppField
            name='title'
            children={(field) => (
              <field.TextField
                label={t('kanban.form.taskTitle')}
                placeholder={t('kanban.form.titlePlaceholder')}
                required
              />
            )}
          />
          <form.AppField
            name='description'
            children={(field) => (
              <field.TextareaField
                label={t('kanban.form.taskDescription')}
                placeholder={t('kanban.form.descriptionPlaceholder')}
              />
            )}
          />
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => handleOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='task-form' size='sm'>
              {t('kanban.action.addTask')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
