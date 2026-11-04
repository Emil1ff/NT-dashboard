'use client';

import { useState } from 'react';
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
import { Input } from '@shared/components/ui/Input';
import { Textarea } from '@shared/components/ui/Textarea';
import { useI18n } from '@core/i18n/I18nProvider';
import { useTaskStore } from '../utils/kanbanStore';

export default function NewTaskDialog() {
  const addTask = useTaskStore((state) => state.addTask);
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [hasTitleError, setHasTitleError] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    const { title, description } = Object.fromEntries(formData);

    if (typeof title !== 'string' || typeof description !== 'string') return;
    if (!title.trim()) {
      setHasTitleError(true);
      return;
    }
    setHasTitleError(false);
    addTask(title, description);
    form.reset();
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setHasTitleError(false);
      }}
    >
      <DialogTrigger render={<Button variant='secondary' size='sm' />}>
        {t('kanban.action.addNewTask')}
      </DialogTrigger>
      <DialogContent className='sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>{t('kanban.form.title')}</DialogTitle>
          <DialogDescription>{t('kanban.form.description')}</DialogDescription>
        </DialogHeader>
        <form id='task-form' className='grid gap-4 py-4' onSubmit={handleSubmit}>
          <div className='grid grid-cols-4 items-center gap-4'>
            <Input
              id='title'
              name='title'
              placeholder={t('kanban.form.titlePlaceholder')}
              aria-label={t('kanban.form.taskTitle')}
              required
              aria-invalid={hasTitleError}
              aria-describedby={hasTitleError ? 'task-title-error' : undefined}
              className='col-span-4'
            />
            {hasTitleError && (
              <p id='task-title-error' role='alert' className='text-destructive col-span-4 text-sm'>
                {t('kanban.validation.titleRequired')}
              </p>
            )}
          </div>
          <div className='grid grid-cols-4 items-center gap-4'>
            <Textarea
              id='description'
              name='description'
              placeholder={t('kanban.form.descriptionPlaceholder')}
              aria-label={t('kanban.form.taskDescription')}
              className='col-span-4'
            />
          </div>
        </form>
        <DialogFooter>
          <Button type='submit' size='sm' form='task-form'>
            {t('kanban.action.addTask')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
