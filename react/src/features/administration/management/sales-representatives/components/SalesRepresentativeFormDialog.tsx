import { ManagementFormDialog } from '../../components/ManagementFormDialog';
import type { SalesRepresentativeRecord } from '../data/salesRepresentativeRecords';

export function SalesRepresentativeFormDialog({
  onSave,
  ...props
}: {
  kind: 'salesRepresentatives';
  open: boolean;
  record?: SalesRepresentativeRecord;
  onOpenChange: (open: boolean) => void;
  onSave: (values: Omit<SalesRepresentativeRecord, 'id'>, id?: string) => void | Promise<void>;
}) {
  return (
    <ManagementFormDialog
      {...props}
      kind='salesRepresentatives'
      onSave={(values, id) => onSave(values as Omit<SalesRepresentativeRecord, 'id'>, id)}
    />
  );
}
