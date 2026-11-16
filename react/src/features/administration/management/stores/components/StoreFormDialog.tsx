import { ManagementFormDialog } from '../../components/ManagementFormDialog';
import type { StoreRecord } from '../data/storeRecords';

export function StoreFormDialog({
  onSave,
  ...props
}: {
  kind: 'stores';
  open: boolean;
  record?: StoreRecord;
  onOpenChange: (open: boolean) => void;
  onSave: (values: Omit<StoreRecord, 'id'>, id?: string) => void;
}) {
  return (
    <ManagementFormDialog
      {...props}
      kind='stores'
      onSave={(values, id) => onSave(values as Omit<StoreRecord, 'id'>, id)}
    />
  );
}
