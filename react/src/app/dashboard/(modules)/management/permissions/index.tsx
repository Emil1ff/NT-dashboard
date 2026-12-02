import { BranchPermissionsPage } from '@features/administration/management/permissions/components/BranchPermissionsPage';

export async function generateMetadata() {
  return { title: 'İdarəetmə paneli: Filial icazələri' };
}

export default function PermissionsPage() {
  return <BranchPermissionsPage />;
}
