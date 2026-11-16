import { getServerI18n } from '@core/i18n/serverI18n';
import { MeasurementUnitsPage } from '@features/inventory/catalog/measurement-units/components/MeasurementUnitsPage';
import { getCatalogUnits } from '@services/api/catalog/catalogApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('catalog.units.measurement.title') }) };
}

export default async function CatalogMeasurementUnitsPage() {
  return <MeasurementUnitsPage data={await getCatalogUnits('measurement')} />;
}
