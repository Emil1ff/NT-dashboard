import type { Metadata } from 'next';
import { BusinessModulePage } from '@features/navigation/components/BusinessModulePage';

export const metadata: Metadata = {
  title: 'Dashboard: Təchizatçılar'
};

export default function SuppliersPage() {
  return (
    <BusinessModulePage
      title='Təchizatçılar'
      section='Alışlar'
      description='Təchizatçı məlumatları, alış əlaqələri və öhdəliklərin idarə edilməsi.'
      icon='suppliers'
    />
  );
}
