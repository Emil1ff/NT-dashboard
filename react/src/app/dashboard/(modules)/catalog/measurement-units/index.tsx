import { getServerI18n } from '@core/i18n/serverI18n';
import { CatalogUnitPage } from '@features/catalog/components/CatalogUnitPage';
import { getCatalogUnits } from '@services/api/catalog/catalogApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('catalog.units.measurement.title') }) };
}

export default async function CatalogMeasurementUnitsPage() {
  return (
    <CatalogUnitPage
      key='catalog-measurement-units'
      kind='measurement'
      data={await getCatalogUnits('measurement')}
    />
  );
}
