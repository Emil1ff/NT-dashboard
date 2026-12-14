import {
  ManagementFormDialog,
  type ManagementStoreOptions
} from '../../components/ManagementFormDialog';
import { useAccess } from '@core/access/AccessProvider';
import { storeFormPermissions } from '@core/access/accessConfig';
import type { StoreRecord } from '../data/storeRecords';

export function StoreFormDialog({
  onSave,
  ...props
}: {
  kind: 'stores';
  open: boolean;
  record?: StoreRecord;
  storeOptions?: ManagementStoreOptions;
  onOpenChange: (open: boolean) => void;
  onSave: (values: Omit<StoreRecord, 'id'>, id?: string) => void | Promise<void>;
}) {
  const { can } = useAccess();

  return (
    <ManagementFormDialog
      {...props}
      kind='stores'
      canEditStoreField={(field) =>
        can(storeFormPermissions[field]) &&
        (Boolean(props.record) || !['manager', 'cashier', 'warehouse'].includes(field))
      }
      onSave={(values, id) => onSave(values as Omit<StoreRecord, 'id'>, id)}
    />
  );
}
