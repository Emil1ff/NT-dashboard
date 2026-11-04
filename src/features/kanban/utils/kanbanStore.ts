import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
import type { TranslationKey } from '@core/i18n/i18n';
// import { persist } from 'zustand/middleware';

export type Priority = 'low' | 'medium' | 'high';

export type Task = {
  id: string;
  title: string;
  titleKey?: TranslationKey;
  priority: Priority;
  description?: string;
  assignee?: string;
  dueDate?: string;
};

type KanbanState = {
  columns: Record<string, Task[]>;
  setColumns: (columns: Record<string, Task[]>) => void;
  addTask: (title: string, description?: string) => void;
};

const initialColumns: Record<string, Task[]> = {
  backlog: [
    {
      id: '1',
      title: '',
      titleKey: 'kanban.mock.migrateStripe',
      priority: 'high',
      assignee: 'Sarah Chen',
      dueDate: '2026-04-08'
    },
    {
      id: '2',
      title: '',
      titleKey: 'kanban.mock.addCsvExport',
      priority: 'medium',
      assignee: 'Marcus Rivera',
      dueDate: '2026-04-12'
    },
    {
      id: '3',
      title: '',
      titleKey: 'kanban.mock.updateOnboarding',
      priority: 'low',
      assignee: 'Priya Sharma',
      dueDate: '2026-04-15'
    },
    {
      id: '9',
      title: '',
      titleKey: 'kanban.mock.auditPermissions',
      priority: 'medium',
      assignee: 'Jordan Kim',
      dueDate: '2026-04-10'
    }
  ],
  inProgress: [
    {
      id: '4',
      title: '',
      titleKey: 'kanban.mock.refactorNotifications',
      priority: 'high',
      assignee: 'Alex Turner',
      dueDate: '2026-04-03'
    },
    {
      id: '5',
      title: '',
      titleKey: 'kanban.mock.buildInvitations',
      priority: 'medium',
      assignee: 'Emily Nakamura',
      dueDate: '2026-04-06'
    },
    {
      id: '10',
      title: '',
      titleKey: 'kanban.mock.fixTimezone',
      priority: 'high',
      assignee: 'Sarah Chen',
      dueDate: '2026-04-04'
    }
  ],
  done: [
    {
      id: '6',
      title: '',
      titleKey: 'kanban.mock.oktaSso',
      priority: 'high',
      assignee: 'Jordan Kim',
      dueDate: '2026-03-22'
    },
    {
      id: '7',
      title: '',
      titleKey: 'kanban.mock.analyticsCharts',
      priority: 'medium',
      assignee: 'Marcus Rivera',
      dueDate: '2026-03-20'
    },
    {
      id: '8',
      title: '',
      titleKey: 'kanban.mock.webhookRetry',
      priority: 'low',
      assignee: 'Alex Turner',
      dueDate: '2026-03-18'
    }
  ]
};

export const useTaskStore = create<KanbanState>()(
  // To enable persistence across refreshes, uncomment the persist wrapper below:
  // persist(
  (set) => ({
    columns: initialColumns,

    setColumns: (columns) => set({ columns }),

    addTask: (title, description) =>
      set((state) => ({
        columns: {
          ...state.columns,
          backlog: [
            {
              id: uuid(),
              title,
              description,
              priority: 'medium' as Priority,
              assignee: undefined,
              dueDate: undefined
            },
            ...(state.columns.backlog ?? [])
          ]
        }
      }))
  })
  //   ,
  //   { name: 'kanban-store' }
  // )
);
