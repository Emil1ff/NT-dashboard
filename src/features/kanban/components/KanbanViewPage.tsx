import PageContainer from '@core/layout/PageContainer';
import { KanbanBoard } from './KanbanBoard';
import NewTaskDialog from './NewTaskDialog';

export default function KanbanViewPage() {
  return (
    <PageContainer
      pageTitle='Kanban'
      pageDescription='Manage tasks with drag and drop'
      pageHeaderAction={<NewTaskDialog />}
    >
      <KanbanBoard />
    </PageContainer>
  );
}
