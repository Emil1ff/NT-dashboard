import KanbanViewPage from '@features/kanban/components/KanbanViewPage';

export const metadata = {
  title: 'Dashboard : Kanban view'
};

export default async function page() {
  return <KanbanViewPage />;
}
