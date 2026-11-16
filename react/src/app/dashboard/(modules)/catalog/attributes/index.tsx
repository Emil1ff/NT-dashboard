import { getServerI18n } from '@core/i18n/serverI18n';
import { CatalogAttributePage } from '@features/inventory/catalog/attributes/components/CatalogAttributePage';
import { getCatalogAttributes } from '@services/api/catalog/catalogApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('catalog.attributes.title') }) };
}

export default async function CatalogAttributesPage() {
  return <CatalogAttributePage data={await getCatalogAttributes()} />;
}
