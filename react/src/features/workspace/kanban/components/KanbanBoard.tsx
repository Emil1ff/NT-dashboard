'use client';

import { useCallback, useRef } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import {
  Kanban,
  KanbanBoard as KanbanBoardPrimitive,
  KanbanOverlay
} from '@shared/components/ui/Kanban';
import { useTaskStore } from '../utils/kanbanStore';
import { KANBAN_COLUMN_TITLES, TaskColumn } from './BoardColumn';
import { TaskCard } from './TaskCard';
import { createRestrictToContainer } from '../utils/restrictToContainer';

export function KanbanBoard() {
  const { t } = useI18n();
  const { columns, setColumns } = useTaskStore();
  const containerRef = useRef<HTMLDivElement>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- factory function, stable after mount
  const restrictToBoard = useCallback(
    createRestrictToContainer(() => containerRef.current),
    []
  );

  const getColumnLabel = useCallback(
    (columnId: string | number) => {
      const value = String(columnId);
      const titleKey = KANBAN_COLUMN_TITLES[value];
      return titleKey ? t(titleKey) : value;
    },
    [t]
  );

  return (
    <div ref={containerRef}>
      <Kanban
        value={columns}
        onValueChange={setColumns}
        getItemValue={(item) => item.id}
        getColumnLabel={getColumnLabel}
        modifiers={[restrictToBoard]}
        autoScroll={false}
      >
        <div className='w-full overflow-x-auto rounded-md pb-4'>
          <KanbanBoardPrimitive className='flex flex-col items-start gap-4 md:flex-row'>
            {Object.entries(columns).map(([columnValue, tasks]) => (
              <TaskColumn key={columnValue} value={columnValue} tasks={tasks} />
            ))}
          </KanbanBoardPrimitive>
        </div>
        <KanbanOverlay>
          {({ value, variant }) => {
            if (variant === 'column') {
              const tasks = columns[value] ?? [];
              return <TaskColumn value={value} tasks={tasks} />;
            }

            const task = Object.values(columns)
              .flat()
              .find((task) => task.id === value);

            if (!task) return null;
            return <TaskCard task={task} />;
          }}
        </KanbanOverlay>
      </Kanban>
    </div>
  );
}
