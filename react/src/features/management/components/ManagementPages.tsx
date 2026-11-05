'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { Badge } from '@shared/components/ui/Badge';
import { ManagementListPage, type ManagementColumn } from './ManagementListPage';

const roleColumns: ManagementColumn[] = [
  { key: 'name', label: 'management.table.name', filterable: true }
];

const storeColumns: ManagementColumn[] = [
  { key: 'code', label: 'management.table.code', filterable: true },
  { key: 'name', label: 'management.table.name' },
  { key: 'address', label: 'management.table.address' },
  { key: 'phone', label: 'management.table.phone' },
  {
    key: 'status',
    label: 'management.table.status',
    render: (record) => <StoreStatus status={record.status} />
  }
];

const representativeColumns: ManagementColumn[] = [
  { key: 'name', label: 'management.table.name', filterable: true },
  { key: 'email', label: 'management.table.email' },
  {
    key: 'bonusMethod',
    label: 'management.table.bonusMethod',
    render: (record) => <BonusMethod method={record.bonusMethod} />
  },
  { key: 'bonusPercent', label: 'management.table.bonusPercent', align: 'right' },
  { key: 'bonusStages', label: 'management.table.bonusStages' }
];

function StoreStatus({ status }: { status: string }) {
  const { t } = useI18n();
  return (
    <Badge variant={status === 'active' ? 'default' : 'secondary'}>
      {t(status === 'active' ? 'management.status.active' : 'management.status.inactive')}
    </Badge>
  );
}

function BonusMethod({ method }: { method: string }) {
  const { t } = useI18n();
  if (method !== 'flat' && method !== 'staged') return method || '—';
  return t(method === 'staged' ? 'management.bonus.staged' : 'management.bonus.flat');
}

export function RolesPage() {
  return (
    <ManagementListPage
      kind='roles'
      title='management.roles.title'
      description='management.roles.description'
      columns={roleColumns}
    />
  );
}

export function StoresPage() {
  return (
    <ManagementListPage
      kind='stores'
      title='management.stores.title'
      description='management.stores.description'
      columns={storeColumns}
      actions={{ exports: false }}
    />
  );
}

export function SalesRepresentativesPage() {
  return (
    <ManagementListPage
      kind='salesRepresentatives'
      title='management.salesRepresentatives.title'
      description='management.salesRepresentatives.description'
      columns={representativeColumns}
    />
  );
}
