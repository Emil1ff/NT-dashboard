import type { Metadata } from 'next';
import { Overview } from '@features/overview/components/OverviewPage';
import { OverviewProvider } from '@features/overview/components/OverviewProvider';
import { getOverview } from '@services/api/overview/overviewApi';

export const metadata: Metadata = {
  title: 'Dashboard overview'
};

export default async function OverviewPage() {
  const data = await getOverview();

  return (
    <OverviewProvider initialData={data}>
      <Overview />
    </OverviewProvider>
  );
}
