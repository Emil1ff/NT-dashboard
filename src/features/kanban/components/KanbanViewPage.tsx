'use client';

import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { KanbanBoard } from './KanbanBoard';
import NewTaskDialog from './NewTaskDialog';

export default function KanbanViewPage() {
  const { t } = useI18n();

  return (
    <PageContainer
      pageTitle={t('kanban.title')}
      pageDescription={t('kanban.description')}
      pageHeaderAction={<NewTaskDialog />}
    >
      <KanbanBoard />
    </PageContainer>
  );
}
