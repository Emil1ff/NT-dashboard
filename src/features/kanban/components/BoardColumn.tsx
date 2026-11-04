'use client';

import { Icons } from '@shared/components/Icons';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { KanbanColumn, KanbanColumnHandle } from '@shared/components/ui/Kanban';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
import type { Task } from '../utils/kanbanStore';
import { TaskCard } from './TaskCard';

export const KANBAN_COLUMN_TITLES: Record<string, TranslationKey> = {
  backlog: 'kanban.column.backlog',
  inProgress: 'kanban.column.inProgress',
  review: 'kanban.column.review',
  done: 'kanban.column.done'
};

interface TaskColumnProps extends Omit<React.ComponentProps<typeof KanbanColumn>, 'children'> {
  tasks: Task[];
}

export function TaskColumn({ value, tasks, ...props }: TaskColumnProps) {
  const { t } = useI18n();
  const titleKey = KANBAN_COLUMN_TITLES[value];

  return (
    <KanbanColumn value={value} className='w-full shrink-0 md:w-[320px]' {...props}>
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <span className='text-sm font-semibold'>{titleKey ? t(titleKey) : value}</span>
          <Badge variant='secondary' className='pointer-events-none rounded-sm'>
            {tasks.length}
          </Badge>
        </div>
        <KanbanColumnHandle
          render={<Button variant='ghost' size='icon' aria-label={t('kanban.action.moveColumn')} />}
        >
          <Icons.gripVertical className='h-4 w-4' />
        </KanbanColumnHandle>
      </div>
      <div className='flex flex-col gap-2 p-0.5'>
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} asHandle />
        ))}
      </div>
    </KanbanColumn>
  );
}
