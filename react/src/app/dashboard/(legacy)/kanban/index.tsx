import KanbanViewPage from '@features/workspace/kanban/components/KanbanViewPage';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('kanban.title') }) };
}

export default async function page() {
  return <KanbanViewPage />;
}
