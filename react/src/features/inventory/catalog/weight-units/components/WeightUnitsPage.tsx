import { CatalogUnitsPage } from '../../components/CatalogUnitsPage';
import type { CatalogResponse, CatalogUnit } from '@services/api/catalog/catalogTypes';

export function WeightUnitsPage({ data }: { data: CatalogResponse<CatalogUnit> }) {
  return <CatalogUnitsPage data={data} kind='weight' />;
}
