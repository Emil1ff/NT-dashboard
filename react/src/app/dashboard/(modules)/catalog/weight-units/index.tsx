import { getServerI18n } from '@core/i18n/serverI18n';
import { WeightUnitsPage } from '@features/inventory/catalog/weight-units/components/WeightUnitsPage';
import { getCatalogUnits } from '@services/api/catalog/catalogApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('catalog.units.weight.title') }) };
}

export default async function CatalogWeightUnitsPage() {
  return <WeightUnitsPage data={await getCatalogUnits('weight')} />;
}
