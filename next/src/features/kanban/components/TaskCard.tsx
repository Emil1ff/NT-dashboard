'use client';

import { Badge } from '@shared/components/ui/Badge';
import { KanbanItem } from '@shared/components/ui/Kanban';
import { useI18n } from '@core/i18n/I18nProvider';
import { localeTags } from '@core/i18n/i18n';
import type { Task } from '../utils/kanbanStore';

interface TaskCardProps extends Omit<React.ComponentProps<typeof KanbanItem>, 'value'> {
  task: Task;
}

export function TaskCard({ task, ...props }: TaskCardProps) {
  const { locale, t } = useI18n();
  const title = task.titleKey ? t(task.titleKey) : task.title;
  const dueDate = task.dueDate
    ? new Intl.DateTimeFormat(localeTags[locale], {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
      }).format(new Date(`${task.dueDate}T00:00:00Z`))
    : null;

  return (
    <KanbanItem
      key={task.id}
      value={task.id}
      {...props}
      render={<div className='bg-card rounded-md border p-3 shadow-xs' />}
    >
      <div className='flex flex-col gap-2'>
        <div className='flex items-center justify-between gap-2'>
          <span className='line-clamp-1 text-sm font-medium'>{title}</span>
          <Badge
            variant={
              task.priority === 'high'
                ? 'destructive'
                : task.priority === 'medium'
                  ? 'default'
                  : 'secondary'
            }
            className='pointer-events-none h-5 rounded-sm px-1.5 text-[11px] capitalize'
          >
            {t(`kanban.priority.${task.priority}` as const)}
          </Badge>
        </div>
        <div className='text-muted-foreground flex items-center justify-between text-xs'>
          {task.assignee && (
            <div className='flex items-center gap-1'>
              <div className='bg-primary/20 size-2 rounded-full' />
              <span className='line-clamp-1'>{task.assignee}</span>
            </div>
          )}
          {task.dueDate && dueDate && (
            <time dateTime={task.dueDate} className='text-[10px] tabular-nums'>
              {dueDate}
            </time>
          )}
        </div>
      </div>
    </KanbanItem>
  );
}
