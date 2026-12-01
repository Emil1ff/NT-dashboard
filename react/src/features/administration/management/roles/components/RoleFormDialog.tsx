import { ManagementFormDialog } from '../../components/ManagementFormDialog';
import type { RoleRecord } from '../data/roleRecords';

export function RoleFormDialog({
  onSave,
  ...props
}: {
  kind: 'roles';
  open: boolean;
  record?: RoleRecord;
  onOpenChange: (open: boolean) => void;
  onSave: (values: Omit<RoleRecord, 'id'>, id?: string) => void | Promise<void>;
}) {
  return (
    <ManagementFormDialog
      {...props}
      kind='roles'
      onSave={(values, id) => onSave(values as Omit<RoleRecord, 'id'>, id)}
    />
  );
}
