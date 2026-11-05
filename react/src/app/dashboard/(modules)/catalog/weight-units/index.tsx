import { getServerI18n } from '@core/i18n/serverI18n';
import { CatalogUnitPage } from '@features/catalog/components/CatalogUnitPage';
import { getCatalogUnits } from '@services/api/catalog/catalogApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('catalog.units.weight.title') }) };
}

export default async function CatalogWeightUnitsPage() {
  return (
    <CatalogUnitPage
      key='catalog-weight-units'
      kind='weight'
      data={await getCatalogUnits('weight')}
    />
  );
}
